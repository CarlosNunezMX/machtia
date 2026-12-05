"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { api, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  HeroBanner,
  M3Button,
  M3FilledField,
  MobileFrame,
  StatusPill,
  UserAvatarBadge,
  getCourseVariantByUuid,
} from "@/components/ui/MachtiaUI";

export default function EditCoursePage() {
  const { uuid } = useParams<{ uuid: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();

  const coursesList = useQuery({ queryKey: ["courses"], queryFn: () => api.courses.list() });
  const course = useQuery({ queryKey: ["course", uuid], queryFn: () => api.courses.get(uuid) });

  const canManage =
    user?.type === "Admin" || (user?.type === "Teacher" && course.data?.ownerUuid === user.uuid);

  const enrollments = useQuery({
    queryKey: ["enrollments", uuid],
    queryFn: () => api.courses.enrollments(uuid),
    enabled: canManage,
  });

  const students = useQuery({
    queryKey: ["users", "students"],
    queryFn: () => api.users.list(),
    enabled: canManage && user?.type === "Admin",
    select: (users) => users.filter((candidate) => candidate.type === "Student"),
  });

  const [name, setName] = useState("");
  const [section, setSection] = useState("");
  const [weekdays, setWeekdays] = useState("");
  const [startTime, setStartTime] = useState("11:00");
  const [endTime, setEndTime] = useState("13:00");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [everyoneCanJoin, setEveryoneCanJoin] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [studentUuid, setStudentUuid] = useState("");
  const [enrollmentErr, setEnrollmentErr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!course.data) return;
    setName(course.data.name);
    setDescription(course.data.description);
    setEveryoneCanJoin(Boolean(course.data.openEnrollment));
    setStartDate(course.data.startDate ? course.data.startDate.slice(0, 10) : "");
    setEndDate(course.data.endDate ? course.data.endDate.slice(0, 10) : "");
    const first = course.data.schedule?.[0];
    if (first) {
      setSection(first.classroom);
      setWeekdays(first.weekdays);
      setStartTime(first.start);
      setEndTime(first.end);
    }
  }, [course.data]);

  const update = useMutation({
    mutationFn: () =>
      api.courses.update(uuid, {
        ownerUuid: course.data?.ownerUuid,
        name: name.trim(),
        description: description.trim(),
        openEnrollment: everyoneCanJoin,
        startDate,
        endDate,
        schedule:
          section.trim() || weekdays.trim()
            ? [
                {
                  uuid: course.data?.schedule?.[0]?.uuid,
                  courseUuid: uuid,
                  classroom: section.trim() || "TBD",
                  weekdays: weekdays.trim() || "Mon",
                  start: startTime || "09:00",
                  end: endTime || "11:00",
                },
              ]
            : [],
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course", uuid] });
      qc.invalidateQueries({ queryKey: ["courses"] });
      router.push(`/courses/${uuid}`);
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const deleteCourse = useMutation({
    mutationFn: () => api.courses.delete(uuid),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["courses"] });
      router.push("/courses");
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const enroll = useMutation({
    mutationFn: (userUuid: string) => api.courses.enroll(uuid, userUuid),
    onSuccess: (_e, enrolledUuid) => {
      qc.invalidateQueries({ queryKey: ["enrollments", uuid] });
      if (studentUuid.trim() === enrolledUuid) setStudentUuid("");
      setEnrollmentErr(null);
    },
    onError: (e) => setEnrollmentErr(errorMessage(e)),
  });

  const unenroll = useMutation({
    mutationFn: (userUuid: string) => api.courses.unenroll(uuid, userUuid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enrollments", uuid] }),
    onError: (e) => setEnrollmentErr(errorMessage(e)),
  });

  if (!user) return null;

  const variant = getCourseVariantByUuid(uuid, coursesList.data);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(null);
    update.mutate();
  };

  return (
    <MobileFrame bottomPadding={48}>
      <HeroBanner
        title="Edit course"
        subtitle="Provide the following information to update the course"
        variant={variant}
        backHref={`/courses/${uuid}`}
      />

      <Box
        sx={{
          px: { xs: "16px", sm: "24px" },
          pt: "24px",
          width: "100%",
          maxWidth: 860,
          mx: "auto",
        }}
      >
        {course.isLoading ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
            <CircularProgress sx={{ color: tokens.inversePrimary }} />
          </Box>
        ) : (
          <>
            {course.error && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(course.error)}</Alert>}
            {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

            <Box component="form" onSubmit={onSubmit}>
              <Box sx={{ display: "grid", gap: "8px" }}>
                <M3FilledField
                  id="edit-course-name"
                  label="Course Name"
                  required
                  value={name}
                  onChange={setName}
                />

                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <M3FilledField
                    id="edit-course-id"
                    label="Course ID"
                    value={uuid.slice(0, 8)}
                    readOnly
                  />
                  <M3FilledField
                    id="edit-course-section"
                    label="Course Section"
                    value={section}
                    onChange={setSection}
                  />
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <M3FilledField
                    id="edit-course-weekdays"
                    label="Weekdays"
                    value={weekdays}
                    onChange={setWeekdays}
                  />
                  <M3FilledField
                    id="edit-course-start-time"
                    label="Start hour"
                    type="time"
                    value={startTime}
                    onChange={setStartTime}
                  />
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <M3FilledField
                    id="edit-course-start-date"
                    label="Start date"
                    type="date"
                    required
                    value={startDate}
                    onChange={setStartDate}
                  />
                  <M3FilledField
                    id="edit-course-end-date"
                    label="End date"
                    type="date"
                    required
                    value={endDate}
                    onChange={setEndDate}
                  />
                </Box>

                <M3FilledField
                  id="edit-course-description"
                  label="Description"
                  multiline
                  rows={3}
                  value={description}
                  onChange={setDescription}
                />
              </Box>

              <FormControlLabel
                sx={{ mt: "10px", ml: 0 }}
                control={
                  <Checkbox
                    checked={everyoneCanJoin}
                    onChange={(e) => setEveryoneCanJoin(e.target.checked)}
                    sx={{
                      color: tokens.onSurfaceVariant,
                      "&.Mui-checked": { color: tokens.inversePrimary },
                    }}
                  />
                }
                label={
                  <Typography sx={{ fontSize: 16, fontWeight: 500, color: "#ffffff" }}>
                    Everyone can join?
                  </Typography>
                }
              />

              <M3Button type="submit" loading={update.isPending} sx={{ mt: "12px" }}>
                Update course
              </M3Button>
            </Box>

            {canManage && (
              <Box
                sx={{
                  mt: 4,
                  p: 2,
                  bgcolor: tokens.surfaceContainer,
                  borderRadius: "8px",
                }}
              >
                <Typography sx={{ fontSize: 20, fontWeight: 700, mb: 0.5 }}>
                  Student enrollment
                </Typography>
                <Typography sx={{ fontSize: 12, color: tokens.onSurfaceVariant, mb: 2 }}>
                  Course UUID: <Box component="code" sx={{ color: tokens.inversePrimary }}>{uuid}</Box>
                </Typography>

                {enrollmentErr && <Alert severity="error" sx={{ mb: 2 }}>{enrollmentErr}</Alert>}
                {user.type === "Admin" && students.error && (
                  <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(students.error)}</Alert>
                )}

                <Stack spacing={1.5}>
                  {user.type === "Admin" ? (
                    <TextField
                      select
                      label="Student"
                      value={studentUuid}
                      onChange={(e) => setStudentUuid(e.target.value)}
                      fullWidth
                      disabled={students.isLoading}
                      size="small"
                    >
                      <MenuItem value="" disabled>
                        Select a student
                      </MenuItem>
                      {(students.data ?? []).map((student) => (
                        <MenuItem key={student.uuid} value={student.uuid}>
                          {student.name} ({student.email})
                        </MenuItem>
                      ))}
                    </TextField>
                  ) : (
                    <M3FilledField
                      id="enroll-student-uuid"
                      label="Student user UUID"
                      placeholder="Paste student UUID"
                      value={studentUuid}
                      onChange={setStudentUuid}
                    />
                  )}

                  <M3Button
                    variantType="secondary"
                    startIcon={<PersonAddIcon />}
                    disabled={!studentUuid.trim() || enroll.isPending}
                    loading={enroll.isPending}
                    onClick={() => {
                      setEnrollmentErr(null);
                      enroll.mutate(studentUuid.trim());
                    }}
                  >
                    Enroll student
                  </M3Button>
                </Stack>

                <Divider sx={{ my: 2 }} />

                {enrollments.error && (
                  <Alert severity="error" sx={{ mb: 1 }}>{errorMessage(enrollments.error)}</Alert>
                )}
                {enrollments.isLoading ? (
                  <Typography sx={{ fontSize: 13, color: tokens.onSurfaceVariant }}>
                    Loading enrollments…
                  </Typography>
                ) : (enrollments.data ?? []).length === 0 ? (
                  <Typography sx={{ fontSize: 13, color: tokens.onSurfaceVariant }}>
                    No students are enrolled yet.
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {(enrollments.data ?? []).map((enrollment) => (
                      <Box
                        key={enrollment.uuid}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1.5,
                          p: 1.25,
                          bgcolor: tokens.surface,
                          borderRadius: "6px",
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
                          <UserAvatarBadge
                            name={enrollment.user?.name ?? "S"}
                            size={36}
                            fontSize={14}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              sx={{
                                fontSize: 14,
                                fontWeight: 700,
                                color: "#ffffff",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {enrollment.user?.name ?? "Student"}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: 11,
                                color: tokens.mutedText,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {enrollment.user?.email ?? enrollment.userUuid}
                            </Typography>
                          </Box>
                        </Box>

                        <Stack direction="row" spacing={1} alignItems="center">
                          <StatusPill
                            label={enrollment.status ? "Active" : "Inactive"}
                            tone={enrollment.status ? "primary" : "muted"}
                          />
                          <Button
                            size="small"
                            onClick={() => {
                              setEnrollmentErr(null);
                              if (enrollment.status) unenroll.mutate(enrollment.userUuid);
                              else enroll.mutate(enrollment.userUuid);
                            }}
                            disabled={unenroll.isPending || enroll.isPending}
                            sx={{
                              minWidth: 0,
                              fontSize: 11,
                              fontWeight: 700,
                              color: enrollment.status ? "#ffb4ab" : tokens.inversePrimary,
                            }}
                          >
                            {enrollment.status ? "Remove" : "Re-add"}
                          </Button>
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>
            )}

            {canManage && (
              <Box sx={{ mt: 3 }}>
                {!confirmDelete ? (
                  <M3Button variantType="danger" onClick={() => setConfirmDelete(true)}>
                    Delete course
                  </M3Button>
                ) : (
                  <Box
                    sx={{
                      bgcolor: tokens.surfaceContainer,
                      borderRadius: "8px",
                      p: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                    }}
                  >
                    <Button
                      onClick={() => deleteCourse.mutate()}
                      disabled={deleteCourse.isPending}
                      sx={{ color: "#ffb4ab", fontWeight: 700, textTransform: "none" }}
                    >
                      Delete
                    </Button>
                    <Button
                      onClick={() => setConfirmDelete(false)}
                      sx={{ color: "#ffffff", fontWeight: 700, textTransform: "none" }}
                    >
                      Keep It
                    </Button>
                  </Box>
                )}
              </Box>
            )}
          </>
        )}
      </Box>
    </MobileFrame>
  );
}
