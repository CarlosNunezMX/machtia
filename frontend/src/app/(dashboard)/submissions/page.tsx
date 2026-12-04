"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { api, errorMessage, type Course } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  BottomNavBar,
  GreetingHeader,
  MobileFrame,
  StatusPill,
  UserAvatarBadge,
} from "@/components/ui/MachtiaUI";

export default function SubmissionsScreenPage() {
  const { user } = useAuth();

  const submissions = useQuery({
    queryKey: ["submissions", "all"],
    enabled: !!user,
    queryFn: () => api.submissions.all(),
  });

  const courses = useQuery({
    queryKey: ["courses"],
    enabled: !!user,
    queryFn: () => api.courses.list(),
  });

  if (!user) return null;

  const isTeacherOrAdmin = user.type === "Admin" || user.type === "Teacher";

  const courseMap = new Map<string, Course>();
  for (const c of courses.data ?? []) {
    courseMap.set(c.uuid, c);
  }

  return (
    <MobileFrame bottomPadding={120}>
      <GreetingHeader name={user.name} userType={user.type} />

      <Box sx={{ px: { xs: "16px", sm: "24px", md: "32px", lg: "40px" } }}>
        <Typography sx={{ fontSize: 24, fontWeight: 700, color: "#ffffff", mb: "14px" }}>
          This week
        </Typography>

        {submissions.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage(submissions.error)}
          </Alert>
        )}

        {submissions.isLoading ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
            <CircularProgress sx={{ color: tokens.inversePrimary }} />
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gap: "10px",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
            }}
          >
            {(submissions.data ?? []).map((sub) => {
              const course = courseMap.get(sub.courseUuid);
              const label = course?.name ?? `Submission ${sub.uuid.slice(0, 8)}`;
              const time = new Date(sub.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              });
              const badgeLabel = sub.grade != null ? `${sub.grade}/10` : "Submitted";

              return (
                <Box
                  key={sub.uuid}
                  component={Link}
                  href={`/submissions/${sub.uuid}`}
                  sx={{
                    bgcolor: tokens.surfaceContainer,
                    borderRadius: "5px",
                    minHeight: 75,
                    px: "14px",
                    py: "14px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                    textDecoration: "none",
                    color: "inherit",
                    "&:hover": { bgcolor: "#2a2730" },
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                    <UserAvatarBadge name={course?.name ?? "S"} size={45} fontSize={18} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 18,
                          fontWeight: 700,
                          lineHeight: 1.2,
                          color: "#ffffff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {label}
                      </Typography>
                      <Typography sx={{ fontSize: 10, color: tokens.mutedText, mt: "2px" }}>
                        Student {sub.ownerUuid.slice(0, 8)} · Submitted at {time}
                      </Typography>
                    </Box>
                  </Box>

                  <StatusPill label={badgeLabel} tone="primary" />
                </Box>
              );
            })}

            {(submissions.data ?? []).length === 0 && (
              <Box
                sx={{
                  gridColumn: "1 / -1",
                  bgcolor: tokens.surfaceContainer,
                  borderRadius: "5px",
                  p: 3,
                  textAlign: "center",
                }}
              >
                <Typography sx={{ fontSize: 15, fontWeight: 600, color: "#ffffff" }}>
                  No submissions yet
                </Typography>
                <Typography sx={{ fontSize: 12, color: tokens.onSurfaceVariant, mt: 0.5 }}>
                  Student assignment submissions will appear here.
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </Box>

      <BottomNavBar
        items={[
          {
            key: "courses",
            label: "Courses",
            icon: <BookmarkIcon sx={{ fontSize: 18 }} />,
            active: false,
            href: "/courses",
          },
          {
            key: "submissions",
            label: isTeacherOrAdmin ? "Students Submissions" : "Assignments",
            icon: <EditOutlinedIcon sx={{ fontSize: 18 }} />,
            active: true,
            href: isTeacherOrAdmin ? "/submissions" : "/assignments",
          },
        ]}
      />
    </MobileFrame>
  );
}
