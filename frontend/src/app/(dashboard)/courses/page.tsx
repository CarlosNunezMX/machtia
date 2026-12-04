"use client";

import { useQuery } from "@tanstack/react-query";
import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import AddIcon from "@mui/icons-material/Add";
import { api, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  BottomNavBar,
  CourseBannerCard,
  ExtendedFab,
  GreetingHeader,
  MobileFrame,
  formatScheduleSummary,
  getCourseVariant,
} from "@/components/ui/MachtiaUI";

export default function CoursesPage() {
  const { user } = useAuth();
  const courses = useQuery({
    queryKey: ["courses"],
    queryFn: () => api.courses.list(),
  });

  if (!user) return null;

  const isTeacherOrAdmin = user.type === "Admin" || user.type === "Teacher";

  return (
    <MobileFrame bottomPadding={180}>
      <GreetingHeader name={user.name} userType={user.type} />

      <Box sx={{ px: { xs: "24px", sm: "32px", md: "40px" } }}>
        {courses.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage(courses.error)}
          </Alert>
        )}

        {courses.isLoading ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 8 }}>
            <CircularProgress sx={{ color: tokens.inversePrimary }} />
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gap: "15px",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                lg: "repeat(3, minmax(0, 1fr))",
              },
            }}
          >
            {(courses.data ?? []).map((course, idx) => (
              <CourseBannerCard
                key={course.uuid}
                course={course}
                variant={getCourseVariant(idx)}
                subtitle={
                  isTeacherOrAdmin
                    ? formatScheduleSummary(course)
                    : course.description || "Teacher"
                }
                href={`/courses/${course.uuid}`}
              />
            ))}

            {(courses.data ?? []).length === 0 && (
              <Box
                sx={{
                  gridColumn: "1 / -1",
                  bgcolor: tokens.surfaceContainer,
                  borderRadius: "16px",
                  p: 3,
                  textAlign: "center",
                }}
              >
                <Typography sx={{ fontSize: 18, fontWeight: 700, color: "#ffffff" }}>
                  No courses yet
                </Typography>
                <Typography sx={{ fontSize: 14, color: tokens.onSurfaceVariant, mt: 0.5 }}>
                  {isTeacherOrAdmin
                    ? "Tap “Create a class” below to set up your first course."
                    : "Tap “Enroll” below or ask a teacher to enroll you in a course."}
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </Box>

      <ExtendedFab
        label={isTeacherOrAdmin ? "Create a class" : "Enroll"}
        icon={<AddIcon sx={{ fontSize: 20 }} />}
        href={isTeacherOrAdmin ? "/courses/new" : "/enroll"}
      />

      <BottomNavBar
        items={[
          {
            key: "courses",
            label: "Courses",
            icon: <BookmarkIcon sx={{ fontSize: 18 }} />,
            active: true,
            href: "/courses",
          },
          isTeacherOrAdmin
            ? {
                key: "submissions",
                label: "Students Submissions",
                icon: <EditOutlinedIcon sx={{ fontSize: 18 }} />,
                active: false,
                href: "/submissions",
              }
            : {
                key: "assignments",
                label: "Assignments",
                icon: <EditOutlinedIcon sx={{ fontSize: 18 }} />,
                active: false,
                href: "/assignments",
              },
        ]}
      />
    </MobileFrame>
  );
}
