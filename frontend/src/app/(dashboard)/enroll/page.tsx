"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, Stack, Typography } from "@mui/material";
import { api, errorMessage, type Course, type CourseSchedule } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  HeroBanner,
  M3Button,
  M3FilledField,
  MobileFrame,
  UserAvatarBadge,
  formatScheduleSummary,
} from "@/components/ui/MachtiaUI";

export default function EnrollPage() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();

  const [queryText, setQueryText] = useState("");
  const [lookedUp, setLookedUp] = useState<{
    uuid: string;
    name?: string;
    schedule: CourseSchedule[];
  } | null>(null);
  const [searchResults, setSearchResults] = useState<Course[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const courses = useQuery({
    queryKey: ["courses"],
    queryFn: () => api.courses.list(),
  });

  const lookupByUuid = useMutation({
    mutationFn: async (courseUuid: string) => {
      const schedule = await api.courses.schedule(courseUuid);
      const existing = (courses.data ?? []).find((c) => c.uuid === courseUuid);
      return { uuid: courseUuid, name: existing?.name, schedule };
    },
    onSuccess: (res) => {
      setErr(null);
      setStatusMsg(null);
      setSearchResults(null);
      setLookedUp(res);
    },
    onError: () => {
      setLookedUp(null);
      setErr("Course not found. Check the Course UUID and try again.");
    },
  });

  const enrollMutation = useMutation({
    mutationFn: (courseUuid: string) => {
      if (!user) throw new Error("Not authenticated");
      return api.courses.enroll(courseUuid, user.uuid);
    },
    onSuccess: (_data, courseUuid) => {
      qc.invalidateQueries({ queryKey: ["courses"] });
      router.push(`/courses/${courseUuid}`);
    },
    onError: (e) => {
      const msg = errorMessage(e);
      if (/permission|forbidden/i.test(msg)) {
        setErr(
          "Self-enrollment is restricted by the server. Share your User UUID with your teacher or admin so they can enroll you.",
        );
      } else {
        setErr(msg);
      }
    },
  });

  if (!user) return null;

  const handleSearch = () => {
    setErr(null);
    setStatusMsg(null);
    const term = queryText.trim().toLowerCase();
    const list = courses.data ?? [];
    const filtered = term
      ? list.filter(
          (c) =>
            c.name.toLowerCase().includes(term) ||
            c.description.toLowerCase().includes(term) ||
            c.uuid.toLowerCase().includes(term),
        )
      : list;
    setLookedUp(null);
    setSearchResults(filtered);
    if (filtered.length === 0) {
      setStatusMsg("No matching courses found in your visible catalog. Enter a Course UUID to look up its schedule.");
    }
  };

  const handleEnroll = () => {
    setErr(null);
    setStatusMsg(null);
    const id = lookedUp?.uuid || queryText.trim();
    if (!id) {
      setErr("Please enter a Course ID first.");
      return;
    }
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!lookedUp && uuidRegex.test(id)) {
      lookupByUuid.mutate(id);
      return;
    }
    enrollMutation.mutate(id);
  };

  return (
    <MobileFrame>
      <HeroBanner
        title="Course Enrollment"
        subtitle="Please type the Course ID"
        variant="enroll"
        backHref="/courses"
      />

      <Box
        sx={{
          px: { xs: "24px", sm: "30px" },
          pt: { xs: "48px", sm: "72px" },
          pb: 4,
          width: "100%",
          maxWidth: 640,
          mx: "auto",
        }}
      >
        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}
        {statusMsg && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {statusMsg}
          </Alert>
        )}

        {lookedUp ? (
          <Box>
            <Box
              sx={{
                bgcolor: tokens.surfaceContainer,
                borderRadius: "5px",
                minHeight: 70,
                px: "12px",
                py: "12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                mb: 2,
              }}
            >
              <UserAvatarBadge name={lookedUp.name ?? "Course"} size={45} fontSize={18} />
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 18, fontWeight: 700, color: "#ffffff" }}>
                  {lookedUp.name ?? `Course ${lookedUp.uuid.slice(0, 8)}`}
                </Typography>
                <Typography sx={{ fontSize: 10, color: tokens.mutedText }}>
                  {lookedUp.schedule[0]
                    ? `${lookedUp.schedule[0].classroom} | ${lookedUp.schedule[0].weekdays} ${lookedUp.schedule[0].start}-${lookedUp.schedule[0].end}`
                    : lookedUp.uuid}
                </Typography>
              </Box>
            </Box>

            <Stack spacing="8px">
              <M3Button
                loading={enrollMutation.isPending}
                onClick={() => enrollMutation.mutate(lookedUp.uuid)}
              >
                Enroll to course
              </M3Button>
              <M3Button
                variantType="secondary"
                onClick={() => {
                  setLookedUp(null);
                  handleSearch();
                }}
              >
                Search a course
              </M3Button>
            </Stack>
          </Box>
        ) : (
          <>
            <M3FilledField
              id="enroll-course-id"
              placeholder="Type the Course ID"
              value={queryText}
              onChange={setQueryText}
            />

            <Stack spacing="8px" sx={{ mt: "22px" }}>
              {searchResults === null && (
                <M3Button
                  loading={lookupByUuid.isPending || enrollMutation.isPending}
                  onClick={handleEnroll}
                >
                  Enroll to course
                </M3Button>
              )}
              <M3Button variantType="secondary" onClick={handleSearch}>
                Search a course
              </M3Button>
            </Stack>

            {searchResults && searchResults.length > 0 && (
              <Stack spacing="8px" sx={{ mt: "16px" }}>
                {searchResults.map((course) => (
                  <Box
                    key={course.uuid}
                    onClick={() => router.push(`/courses/${course.uuid}`)}
                    sx={{
                      bgcolor: tokens.surfaceContainer,
                      borderRadius: "5px",
                      minHeight: 70,
                      px: "12px",
                      py: "12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      cursor: "pointer",
                      "&:hover": { bgcolor: "#2a2730" },
                    }}
                  >
                    <UserAvatarBadge name={course.name} size={45} fontSize={18} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 18,
                          fontWeight: 700,
                          color: "#ffffff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {course.name}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 10,
                          color: tokens.mutedText,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {formatScheduleSummary(course)}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            )}
          </>
        )}

        <Typography sx={{ mt: 3, fontSize: 12, color: tokens.onSurfaceVariant, textAlign: "center" }}>
          Your User UUID:{" "}
          <Box component="code" sx={{ color: tokens.inversePrimary }}>
            {user.uuid}
          </Box>
        </Typography>
      </Box>
    </MobileFrame>
  );
}
