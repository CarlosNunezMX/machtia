"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import AddIcon from "@mui/icons-material/Add";
import { api, errorMessage, type Assignment, type Submission } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  BottomNavBar,
  ExtendedFab,
  HeroBanner,
  M3Button,
  M3FilledField,
  MobileFrame,
  StatusPill,
  UserAvatarBadge,
  formatDueLabel,
  formatScheduleSummary,
  getCourseVariantByUuid,
} from "@/components/ui/MachtiaUI";

type LocalAnnouncement = {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
};

export default function CourseDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"assignments" | "announcements">("assignments");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Local announcements state (backend has no announcements endpoint yet)
  const storageKey = `machtia_announcements_${uuid}`;
  const [announcements, setAnnouncements] = useState<LocalAnnouncement[]>([]);
  const [composerMode, setComposerMode] = useState<"closed" | "create" | "edit">("closed");
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [announcementBody, setAnnouncementBody] = useState("");
  const [confirmDeleteAnnouncementId, setConfirmDeleteAnnouncementId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setAnnouncements(JSON.parse(raw) as LocalAnnouncement[]);
    } catch {
      setAnnouncements([]);
    }
  }, [storageKey]);

  const persistAnnouncements = (next: LocalAnnouncement[]) => {
    setAnnouncements(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const coursesList = useQuery({ queryKey: ["courses"], queryFn: () => api.courses.list() });
  const course = useQuery({ queryKey: ["course", uuid], queryFn: () => api.courses.get(uuid) });
  const assignments = useQuery({
    queryKey: ["assignments", uuid],
    queryFn: () => api.assignments.byCourse(uuid),
  });

  const mySubmissions = useQuery({
    queryKey: ["submissions", "mine", user?.uuid],
    enabled: user?.type === "Student" && !!user?.uuid,
    queryFn: () => api.submissions.byUser(user!.uuid),
  });

  const deleteAssignment = useMutation({
    mutationFn: (assignmentUuid: string) => api.assignments.delete(assignmentUuid),
    onSuccess: () => {
      setConfirmDeleteId(null);
      qc.invalidateQueries({ queryKey: ["assignments", uuid] });
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  if (!user) return null;

  const canManage =
    user.type === "Admin" || (user.type === "Teacher" && course.data?.ownerUuid === user.uuid);
  const courseVariant = getCourseVariantByUuid(uuid, coursesList.data);

  const subByAssignment = new Map<string, Submission>();
  for (const s of mySubmissions.data ?? []) {
    subByAssignment.set(s.assignmentUuid, s);
  }

  const nowMs = Date.now();
  const weekAheadMs = nowMs + 7 * 86400000;

  const thisWeek: Assignment[] = [];
  const comingSoon: Assignment[] = [];

  for (const a of assignments.data ?? []) {
    if (!a.dueAt) {
      comingSoon.push(a);
      continue;
    }
    const dueMs = new Date(a.dueAt).getTime();
    if (dueMs <= weekAheadMs) {
      thisWeek.push(a);
    } else {
      comingSoon.push(a);
    }
  }

  const getStudentStatus = (a: Assignment): { label: string; tone: "primary" | "error" | "muted" } => {
    const sub = subByAssignment.get(a.uuid);
    if (sub) {
      if (sub.grade != null) return { label: `${sub.grade}/10`, tone: "primary" };
      return { label: "Submitted", tone: "primary" };
    }
    if (a.dueAt && new Date(a.dueAt).getTime() > weekAheadMs) {
      return { label: "Not opened", tone: "muted" };
    }
    return { label: "Pendiente", tone: "error" };
  };

  const renderAssignmentCard = (a: Assignment) => {
    const isDeleting = confirmDeleteId === a.uuid;
    const studentStatus = getStudentStatus(a);

    if (isDeleting && canManage) {
      return (
        <Box
          key={a.uuid}
          sx={{
            bgcolor: tokens.surfaceContainer,
            borderRadius: "5px",
            height: 75,
            px: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Button
            onClick={() => deleteAssignment.mutate(a.uuid)}
            disabled={deleteAssignment.isPending}
            sx={{ color: "#ffffff", fontSize: 15, fontWeight: 700, textTransform: "none", p: 0 }}
          >
            Are you sure?
          </Button>
          <Button
            onClick={() => setConfirmDeleteId(null)}
            sx={{ color: "#ffffff", fontSize: 15, fontWeight: 700, textTransform: "none", p: 0 }}
          >
            Keep It
          </Button>
        </Box>
      );
    }

    return (
      <Box
        key={a.uuid}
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
        }}
      >
        <Box
          component={Link}
          href={`/assignments/${a.uuid}`}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flex: 1,
            minWidth: 0,
            textDecoration: "none",
            color: "inherit",
            "&:hover .assign-title": { color: tokens.inversePrimary },
          }}
        >
          <Box
            component="img"
            src="/figma/icon-edit-circle.svg"
            alt=""
            sx={{ width: 45, height: 45, flexShrink: 0 }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              className="assign-title"
              sx={{
                fontSize: 18,
                fontWeight: 700,
                lineHeight: 1.2,
                color: "#ffffff",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                transition: "color 150ms ease",
              }}
            >
              {a.title}
            </Typography>
            <Typography
              sx={{
                fontSize: 10,
                fontWeight: 400,
                color: tokens.mutedText,
                mt: "2px",
              }}
            >
              {formatDueLabel(a.dueAt)}
            </Typography>
          </Box>
        </Box>

        {canManage ? (
          <Box
            component="button"
            type="button"
            aria-label={`Delete ${a.title}`}
            onClick={() => setConfirmDeleteId(a.uuid)}
            sx={{
              border: 0,
              bgcolor: "transparent",
              p: "6px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 1,
              flexShrink: 0,
              "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
            }}
          >
            <Box component="img" src="/figma/icon-trash.svg" alt="" sx={{ width: 18, height: 20 }} />
          </Box>
        ) : (
          <StatusPill label={studentStatus.label} tone={studentStatus.tone} />
        )}
      </Box>
    );
  };

  return (
    <MobileFrame bottomPadding={canManage ? 185 : 120}>
      <HeroBanner
        title={course.data?.name ?? "Course"}
        subtitle={
          course.data
            ? canManage
              ? formatScheduleSummary(course.data)
              : course.data.description || "Teacher"
            : undefined
        }
        variant={courseVariant}
        backHref="/courses"
        rightAction={
          canManage ? (
            <Box
              component={Link}
              href={`/courses/${uuid}/edit`}
              aria-label="Course settings"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                mr: "-7px",
                mt: "-7px",
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(255,255,255,0.14)" },
              }}
            >
              <Box component="img" src="/figma/icon-settings.svg" alt="" sx={{ width: 17, height: 17 }} />
            </Box>
          ) : undefined
        }
      />

      <Box sx={{ px: { xs: "16px", sm: "24px", md: "32px", lg: "40px" }, pt: "24px" }}>
        {course.error && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(course.error)}</Alert>}
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

        {tab === "assignments" ? (
          <>
            {assignments.error && (
              <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(assignments.error)}</Alert>
            )}
            {assignments.isLoading ? (
              <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
                <CircularProgress sx={{ color: tokens.inversePrimary }} />
              </Box>
            ) : (
              <>
                <Typography sx={{ fontSize: 24, fontWeight: 700, color: "#ffffff", mb: "12px" }}>
                  This week
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gap: "10px",
                    gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                  }}
                >
                  {thisWeek.map(renderAssignmentCard)}
                  {thisWeek.length === 0 && (
                    <Typography
                      sx={{
                        gridColumn: "1 / -1",
                        fontSize: 13,
                        color: tokens.onSurfaceVariant,
                        py: 1,
                      }}
                    >
                      No assignments due this week.
                    </Typography>
                  )}
                </Box>

                <Typography sx={{ fontSize: 24, fontWeight: 700, color: "#ffffff", mt: "28px", mb: "12px" }}>
                  Coming Soon
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gap: "10px",
                    gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                  }}
                >
                  {comingSoon.map(renderAssignmentCard)}
                  {comingSoon.length === 0 && (
                    <Typography
                      sx={{
                        gridColumn: "1 / -1",
                        fontSize: 13,
                        color: tokens.onSurfaceVariant,
                        py: 1,
                      }}
                    >
                      No upcoming assignments.
                    </Typography>
                  )}
                </Box>
              </>
            )}
          </>
        ) : (
          <Box>
            {composerMode !== "closed" ? (
              <Box>
                <Typography sx={{ fontSize: 24, fontWeight: 700, color: "#ffffff", mb: "12px" }}>
                  {composerMode === "create" ? "Create an announcement" : "Edit announcement"}
                </Typography>
                <Box
                  sx={{
                    bgcolor: tokens.surfaceContainer,
                    borderRadius: "5px",
                    p: "18px",
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: "10px", mb: 2 }}>
                    <UserAvatarBadge name={user.name} size={45} fontSize={18} />
                    <Box>
                      <Typography sx={{ fontSize: 18, fontWeight: 700, color: "#ffffff" }}>
                        {user.name}
                      </Typography>
                      <Typography sx={{ fontSize: 10, color: tokens.mutedText }}>
                        This is going to be visible in this course
                      </Typography>
                    </Box>
                  </Box>
                  <M3FilledField
                    id="announcement-body"
                    placeholder="Write your announcement..."
                    multiline
                    rows={4}
                    value={announcementBody}
                    onChange={setAnnouncementBody}
                  />
                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    <M3Button
                      variantType="secondary"
                      onClick={() => {
                        setComposerMode("closed");
                        setAnnouncementBody("");
                        setEditingAnnouncementId(null);
                      }}
                    >
                      Cancel
                    </M3Button>
                    <M3Button
                      disabled={!announcementBody.trim()}
                      onClick={() => {
                        if (composerMode === "create") {
                          const next: LocalAnnouncement = {
                            id: crypto.randomUUID(),
                            authorName: user.name,
                            body: announcementBody.trim(),
                            createdAt: new Date().toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            }),
                          };
                          persistAnnouncements([next, ...announcements]);
                        } else if (editingAnnouncementId) {
                          persistAnnouncements(
                            announcements.map((item) =>
                              item.id === editingAnnouncementId
                                ? { ...item, body: announcementBody.trim() }
                                : item,
                            ),
                          );
                        }
                        setComposerMode("closed");
                        setAnnouncementBody("");
                        setEditingAnnouncementId(null);
                      }}
                    >
                      {composerMode === "create" ? "Publish announcement" : "Update announcement"}
                    </M3Button>
                  </Stack>
                </Box>
              </Box>
            ) : (
              <>
                <Typography sx={{ fontSize: 24, fontWeight: 700, color: "#ffffff", mb: "12px" }}>
                  Announcements
                </Typography>

                <Stack spacing="16px">
                  {announcements.map((ann) => {
                    if (confirmDeleteAnnouncementId === ann.id && canManage) {
                      return (
                        <Box
                          key={ann.id}
                          sx={{
                            bgcolor: tokens.surfaceContainer,
                            borderRadius: "5px",
                            height: 90,
                            px: "20px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <Button
                            onClick={() => {
                              persistAnnouncements(announcements.filter((a) => a.id !== ann.id));
                              setConfirmDeleteAnnouncementId(null);
                            }}
                            sx={{ color: "#ffffff", fontSize: 15, fontWeight: 700, textTransform: "none" }}
                          >
                            Are you sure?
                          </Button>
                          <Button
                            onClick={() => setConfirmDeleteAnnouncementId(null)}
                            sx={{ color: "#ffffff", fontSize: 15, fontWeight: 700, textTransform: "none" }}
                          >
                            Keep It
                          </Button>
                        </Box>
                      );
                    }

                    return (
                      <Box
                        key={ann.id}
                        sx={{
                          bgcolor: tokens.surfaceContainer,
                          borderRadius: "5px",
                          p: "18px",
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1,
                            mb: "12px",
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                            <UserAvatarBadge name={ann.authorName} size={45} fontSize={18} />
                            <Box sx={{ minWidth: 0 }}>
                              <Typography sx={{ fontSize: 18, fontWeight: 700, color: "#ffffff" }}>
                                {ann.authorName}
                              </Typography>
                              <Typography sx={{ fontSize: 10, color: tokens.mutedText }}>
                                Today at {ann.createdAt} hours
                              </Typography>
                            </Box>
                          </Box>

                          {canManage && (
                            <Stack direction="row" spacing={0.5}>
                              <Button
                                size="small"
                                onClick={() => {
                                  setEditingAnnouncementId(ann.id);
                                  setAnnouncementBody(ann.body);
                                  setComposerMode("edit");
                                }}
                                sx={{ minWidth: 32, color: tokens.onSurfaceVariant }}
                              >
                                <EditOutlinedIcon sx={{ fontSize: 18 }} />
                              </Button>
                              <Button
                                size="small"
                                onClick={() => setConfirmDeleteAnnouncementId(ann.id)}
                                sx={{ minWidth: 32 }}
                              >
                                <Box component="img" src="/figma/icon-trash.svg" alt="" sx={{ width: 16, height: 18 }} />
                              </Button>
                            </Stack>
                          )}
                        </Box>

                        <Typography sx={{ fontSize: 13, lineHeight: 1.45, color: "#ffffff", whiteSpace: "pre-wrap" }}>
                          {ann.body}
                        </Typography>
                      </Box>
                    );
                  })}

                  {announcements.length === 0 && (
                    <Box
                      sx={{
                        bgcolor: tokens.surfaceContainer,
                        borderRadius: "5px",
                        p: 3,
                        textAlign: "center",
                      }}
                    >
                      <Typography sx={{ fontSize: 15, fontWeight: 600, color: "#ffffff" }}>
                        No announcements yet
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: tokens.onSurfaceVariant, mt: 0.5 }}>
                        {canManage
                          ? "Post a course update using the button below."
                          : "Your teacher hasn’t posted any announcements yet."}
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </>
            )}
          </Box>
        )}
      </Box>

      {canManage && tab === "assignments" && (
        <ExtendedFab
          label="New Assignment"
          icon={<AddIcon sx={{ fontSize: 20 }} />}
          href={`/courses/${uuid}/assignments/new`}
        />
      )}

      {canManage && tab === "announcements" && composerMode === "closed" && (
        <ExtendedFab
          label="New Announcement"
          icon={<AddIcon sx={{ fontSize: 20 }} />}
          onClick={() => {
            setAnnouncementBody("");
            setComposerMode("create");
          }}
        />
      )}

      <BottomNavBar
        items={[
          {
            key: "assignments",
            label: "Assignments",
            icon: <EditOutlinedIcon sx={{ fontSize: 18 }} />,
            active: tab === "assignments",
            onClick: () => setTab("assignments"),
          },
          {
            key: "announcements",
            label: "Announcements",
            icon: <GroupOutlinedIcon sx={{ fontSize: 18 }} />,
            active: tab === "announcements",
            onClick: () => setTab("announcements"),
          },
        ]}
      />
    </MobileFrame>
  );
}
