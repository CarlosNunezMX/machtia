"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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

  const searchMutation = useMutation({
    mutationFn: (term: string) => api.courses.search(term),
    onSuccess: (results) => {
      setErr(null);
      setLookedUp(null);
      setSearchResults(results.length > 0 ? results : null);
      setStatusMsg(
        results.length === 0
          ? "No open courses match that name. Private courses can only be joined with their Course ID."
          : null,
      );
    },
    onError: (e) => {
      setLookedUp(null);
      setSearchResults(null);
      setErr(errorMessage(e));
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (term: string) => api.courses.search(term),
    onSuccess: (results) => {
      setErr(null);
      setSearchResults(null);
      if (results.length === 1) {
        const course = results[0];
        setLookedUp({ uuid: course.uuid, name: course.name, schedule: course.schedule });
        setStatusMsg("Course found. Tap “Enroll to course” to confirm.");
      } else if (results.length > 1) {
        setLookedUp(null);
        setSearchResults(results);
        setStatusMsg("Multiple courses match. Select the one you want to enroll in.");
      } else {
        setLookedUp(null);
        setErr(
          "No course found. Check the Course ID, or search by name for courses open to everyone.",
        );
      }
    },
    onError: (e) => {
      setLookedUp(null);
      setSearchResults(null);
      setErr(errorMessage(e));
    },
  });

  if (!user) return null;

  const handleSearch = () => {
    setErr(null);
    setStatusMsg(null);
    setLookedUp(null);
    setSearchResults(null);
    searchMutation.mutate(queryText.trim());
  };

  const handleEnroll = () => {
    if (enrollMutation.isPending || resolveMutation.isPending) return;
    setErr(null);
    setStatusMsg(null);
    if (lookedUp) {
      enrollMutation.mutate(lookedUp.uuid);
      return;
    }
    const term = queryText.trim();
    if (!term) {
      setErr("Please enter a Course ID or course name first.");
      return;
    }
    resolveMutation.mutate(term);
  };

  return (
    <MobileFrame>
      <HeroBanner
        title="Course Enrollment"
        subtitle="Type the Course ID, or search open courses by name"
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
              placeholder="Course ID or course name"
              value={queryText}
              onChange={(value) => {
                setQueryText(value);
                setSearchResults(null);
                setStatusMsg(null);
                setErr(null);
              }}
            />
            <Typography sx={{ mt: 1, fontSize: 12, color: tokens.onSurfaceVariant, lineHeight: 1.4 }}>
              Name search only shows courses open to everyone. Private courses can only be joined
              with their Course ID.
            </Typography>

            <Stack spacing="8px" sx={{ mt: "22px" }}>
              {searchResults === null && (
                <M3Button
                  loading={resolveMutation.isPending || enrollMutation.isPending}
                  onClick={handleEnroll}
                >
                  Enroll to course
                </M3Button>
              )}
              <M3Button variantType="secondary" loading={searchMutation.isPending} onClick={handleSearch}>
                Search a course
              </M3Button>
            </Stack>

            {searchResults && searchResults.length > 0 && (
              <Stack spacing="8px" sx={{ mt: "16px" }}>
                {searchResults.map((course) => (
                  <Box
                    key={course.uuid}
                    onClick={() => {
                      setLookedUp({ uuid: course.uuid, name: course.name, schedule: course.schedule });
                      setSearchResults(null);
                      setStatusMsg(null);
                    }}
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
