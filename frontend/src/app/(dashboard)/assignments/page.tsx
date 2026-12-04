"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { api, errorMessage, type Assignment, type Submission } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  BottomNavBar,
  GreetingHeader,
  MobileFrame,
  StatusPill,
  formatDueLabel,
} from "@/components/ui/MachtiaUI";

export default function AssignmentsScreenPage() {
  const { user } = useAuth();

  const assignments = useQuery({
    queryKey: ["assignments", "unsubmitted"],
    enabled: user?.type === "Student",
    queryFn: () => api.assignments.unsubmitted(),
  });

  const mySubmissions = useQuery({
    queryKey: ["submissions", "mine", user?.uuid],
    enabled: user?.type === "Student" && !!user?.uuid,
    queryFn: () => api.submissions.byUser(user!.uuid),
  });

  if (!user) return null;

  const subMap = new Map<string, Submission>();
  for (const s of mySubmissions.data ?? []) {
    subMap.set(s.assignmentUuid, s);
  }

  const getBadge = (a: Assignment): { label: string; tone: "primary" | "error" | "muted" } => {
    const sub = subMap.get(a.uuid);
    if (sub) {
      if (sub.grade != null) return { label: `${sub.grade}/10`, tone: "primary" };
      return { label: "Submitted", tone: "primary" };
    }
    return { label: "Pendiente", tone: "error" };
  };

  return (
    <MobileFrame bottomPadding={120}>
      <GreetingHeader name={user.name} userType={user.type} />

      <Box sx={{ px: { xs: "16px", sm: "24px", md: "32px", lg: "40px" } }}>
        <Typography sx={{ fontSize: 24, fontWeight: 700, color: "#ffffff", mb: "14px" }}>
          This week
        </Typography>

        {assignments.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage(assignments.error)}
          </Alert>
        )}

        {assignments.isLoading ? (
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
            {(assignments.data ?? []).map((a) => {
              const badge = getBadge(a);
              return (
                <Box
                  key={a.uuid}
                  component={Link}
                  href={`/assignments/${a.uuid}`}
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
                    <Box
                      component="img"
                      src="/figma/icon-edit-circle.svg"
                      alt=""
                      sx={{ width: 45, height: 45, flexShrink: 0 }}
                    />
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
                        {a.title}
                      </Typography>
                      <Typography sx={{ fontSize: 10, color: tokens.mutedText, mt: "2px" }}>
                        {formatDueLabel(a.dueAt)}
                      </Typography>
                    </Box>
                  </Box>

                  <StatusPill label={badge.label} tone={badge.tone} />
                </Box>
              );
            })}

            {(assignments.data ?? []).length === 0 && (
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
                  No assignments yet
                </Typography>
                <Typography sx={{ fontSize: 12, color: tokens.onSurfaceVariant, mt: 0.5 }}>
                  Assignments from your enrolled courses will appear here.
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
            key: "assignments",
            label: "Assignments",
            icon: <EditOutlinedIcon sx={{ fontSize: 18 }} />,
            active: true,
            href: "/assignments",
          },
        ]}
      />
    </MobileFrame>
  );
}
