"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, CircularProgress, Stack, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import { api, downloadAttachment, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  AttachmentThumbCard,
  BottomNavBar,
  FileListRow,
  HeroBanner,
  M3Button,
  MobileFrame,
  StatusPill,
  UserAvatarBadge,
  formatDueLabel,
  getCourseVariantByUuid,
} from "@/components/ui/MachtiaUI";

export default function AssignmentDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [teacherTab, setTeacherTab] = useState<"assignment" | "submissions">("assignment");
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const coursesList = useQuery({ queryKey: ["courses"], queryFn: () => api.courses.list() });
  const assignment = useQuery({
    queryKey: ["assignment", uuid],
    queryFn: () => api.assignments.get(uuid),
  });

  const submissions = useQuery({
    queryKey: ["submissions", "assignment", uuid],
    enabled: !!user && user.type !== "Student",
    queryFn: () => api.submissions.byAssignment(uuid),
  });

  const mySubmissions = useQuery({
    queryKey: ["submissions", "mine", user?.uuid],
    enabled: user?.type === "Student" && !!user?.uuid,
    queryFn: () => api.submissions.byUser(user!.uuid),
  });

  const submitWork = useMutation({
    mutationFn: async () => {
      const sub = await api.submissions.create({ assignmentUuid: uuid });
      for (const file of stagedFiles) {
        await api.submissions.uploadFile(sub.uuid, file);
      }
      return sub;
    },
    onSuccess: () => {
      setStagedFiles([]);
      setErr(null);
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const uploadMoreFiles = useMutation({
    mutationFn: async (submissionUuid: string) => {
      for (const file of stagedFiles) {
        await api.submissions.uploadFile(submissionUuid, file);
      }
    },
    onSuccess: () => {
      setStagedFiles([]);
      setErr(null);
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const deleteSubmission = useMutation({
    mutationFn: (submissionUuid: string) => api.submissions.delete(submissionUuid),
    onSuccess: () => {
      setErr(null);
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const deleteSubmissionFile = useMutation({
    mutationFn: (fileUuid: string) => api.submissions.deleteFile(fileUuid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["submissions"] }),
    onError: (e) => setErr(errorMessage(e)),
  });

  if (!user) return null;

  const a = assignment.data;
  const isTeacherOrAdmin = user.type !== "Student";
  const mine = (mySubmissions.data ?? []).find((s) => s.assignmentUuid === uuid);
  const courseVariant = getCourseVariantByUuid(a?.courseUuid ?? uuid, coursesList.data);

  const isPastDue = a?.dueAt ? Date.now() > new Date(a.dueAt).getTime() : false;
  const lateAllowed = Boolean(a?.lateSubmissionsAllowed);
  const canSubmit = !isPastDue || lateAllowed;

  return (
    <MobileFrame bottomPadding={isTeacherOrAdmin ? 120 : 40}>
      <HeroBanner
        title={a?.title ?? "Assignment"}
        subtitle={a ? formatDueLabel(a.dueAt, "Due at") : undefined}
        variant={courseVariant}
        backHref={a ? `/courses/${a.courseUuid}` : "/courses"}
        rightAction={
          isTeacherOrAdmin ? (
            <Box
              component={Link}
              href={`/assignments/${uuid}/edit`}
              aria-label="Edit assignment"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                mr: "-7px",
                mt: "-7px",
                borderRadius: "50%",
                color: "#ffffff",
                "&:hover": { bgcolor: "rgba(255,255,255,0.14)" },
              }}
            >
              <EditOutlinedIcon sx={{ fontSize: 20 }} />
            </Box>
          ) : undefined
        }
      />

      <Box
        sx={{
          px: { xs: "16px", sm: "24px" },
          pt: "16px",
          width: "100%",
          maxWidth: 900,
          mx: "auto",
        }}
      >
        {assignment.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage(assignment.error)}
          </Alert>
        )}
        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}

        {assignment.isLoading ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
            <CircularProgress sx={{ color: tokens.inversePrimary }} />
          </Box>
        ) : isTeacherOrAdmin && teacherTab === "submissions" ? (
          <Stack spacing="10px" sx={{ pt: "4px" }}>
            {submissions.error && (
              <Alert severity="error">{errorMessage(submissions.error)}</Alert>
            )}
            {(submissions.data ?? []).map((s) => {
              const submittedTime = new Date(s.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              });
              return (
                <Box
                  key={s.uuid}
                  component={Link}
                  href={`/submissions/${s.uuid}`}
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
                    <UserAvatarBadge name={s.ownerUuid} size={45} fontSize={18} />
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
                        Student {s.ownerUuid.slice(0, 8)}
                      </Typography>
                      <Typography sx={{ fontSize: 10, color: tokens.mutedText, mt: "2px" }}>
                        Submitted at {submittedTime}
                      </Typography>
                    </Box>
                  </Box>

                  <StatusPill
                    label={s.grade != null ? `${s.grade}/10` : "Submitted"}
                    tone="primary"
                  />
                </Box>
              );
            })}
            {(submissions.data ?? []).length === 0 && (
              <Box
                sx={{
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
                  Student submissions for this assignment will appear here.
                </Typography>
              </Box>
            )}
          </Stack>
        ) : (
          <>
            <Typography sx={{ fontSize: 20, fontWeight: 600, color: "#ffffff", mb: "10px" }}>
              Activity Details
            </Typography>
            <Box
              sx={{
                bgcolor: tokens.surfaceContainer,
                borderRadius: "8px",
                minHeight: 140,
                p: "12px",
              }}
            >
              <Typography
                sx={{
                  fontSize: 16,
                  fontWeight: 400,
                  lineHeight: 1.45,
                  color: "#ffffff",
                  whiteSpace: "pre-wrap",
                }}
              >
                {a?.body}
              </Typography>
            </Box>

            <Typography sx={{ fontSize: 20, fontWeight: 600, color: "#ffffff", mt: "22px", mb: "8px" }}>
              Teacher Attachments
            </Typography>
            <Box
              sx={{
                bgcolor: tokens.surfaceContainer,
                borderRadius: "8px",
                minHeight: 100,
                p: "16px",
              }}
            >
              {(a?.attachments ?? []).length === 0 ? (
                <Typography sx={{ fontSize: 13, color: tokens.onSurfaceVariant }}>
                  No teacher attachments provided.
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {(a?.attachments ?? []).map((att) => (
                    <AttachmentThumbCard
                      key={att.uuid}
                      name={att.name}
                      onClick={() => downloadAttachment(att.uuid, att.name)}
                    />
                  ))}
                </Box>
              )}
            </Box>

            {user.type === "Student" && (
              <Box
                sx={{
                  mt: "20px",
                  bgcolor: tokens.surfaceBright,
                  borderRadius: "16px",
                  p: "16px",
                }}
              >
                {isPastDue && (
                  <Typography
                    sx={{
                      fontSize: 16,
                      fontWeight: 600,
                      color: "#ffffff",
                      textAlign: "center",
                      mb: canSubmit ? "14px" : 0,
                    }}
                  >
                    {lateAllowed
                      ? "Late submissions are allowed"
                      : "Late submissions aren’t allowed"}
                  </Typography>
                )}

                {mine ? (
                  <Stack spacing={1.5}>
                    {mine.grade != null && (
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 600, color: tokens.onSurfaceVariant }}>
                          Grade
                        </Typography>
                        <StatusPill label={`${mine.grade}/10`} tone="primary" />
                      </Box>
                    )}

                    {(mine.attachments ?? []).map((att) => (
                      <FileListRow
                        key={att.uuid}
                        name={att.name}
                        mime={att.mime}
                        onDownload={() => downloadAttachment(att.uuid, att.name)}
                        onRemove={
                          canSubmit
                            ? () => deleteSubmissionFile.mutate(att.uuid)
                            : undefined
                        }
                      />
                    ))}

                    {stagedFiles.map((file, idx) => (
                      <FileListRow
                        key={`${file.name}-${idx}`}
                        name={file.name}
                        mime={file.type}
                        onRemove={() => setStagedFiles((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    ))}

                    {canSubmit && (
                      <Stack spacing="8px">
                        {stagedFiles.length > 0 && (
                          <M3Button
                            loading={uploadMoreFiles.isPending}
                            onClick={() => uploadMoreFiles.mutate(mine.uuid)}
                            startIcon={
                              <Box component="img" src="/figma/icon-send.svg" alt="" sx={{ width: 22, height: 20 }} />
                            }
                          >
                            Upload selected files
                          </M3Button>
                        )}
                        <M3Button
                          component="label"
                          variantType="secondary"
                          startIcon={
                            <Box component="img" src="/figma/icon-add-circle.svg" alt="" sx={{ width: 21, height: 21 }} />
                          }
                        >
                          Add a file
                          <input
                            type="file"
                            hidden
                            multiple
                            onChange={(e) => {
                              const files = Array.from(e.target.files ?? []);
                              if (files.length > 0) setStagedFiles((prev) => [...prev, ...files]);
                              e.target.value = "";
                            }}
                          />
                        </M3Button>
                        <M3Button
                          variantType="secondary"
                          loading={deleteSubmission.isPending}
                          onClick={() => deleteSubmission.mutate(mine.uuid)}
                          startIcon={
                            <Box component="img" src="/figma/icon-send.svg" alt="" sx={{ width: 22, height: 20 }} />
                          }
                        >
                          Unsubmit your work
                        </M3Button>
                      </Stack>
                    )}
                  </Stack>
                ) : canSubmit ? (
                  <Stack spacing={1.5}>
                    {stagedFiles.map((file, idx) => (
                      <FileListRow
                        key={`${file.name}-${idx}`}
                        name={file.name}
                        mime={file.type}
                        onRemove={() => setStagedFiles((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    ))}

                    <Stack spacing="8px">
                      <M3Button
                        loading={submitWork.isPending}
                        onClick={() => {
                          setErr(null);
                          submitWork.mutate();
                        }}
                        startIcon={
                          <Box component="img" src="/figma/icon-send.svg" alt="" sx={{ width: 22, height: 20 }} />
                        }
                      >
                        Submit your work
                      </M3Button>

                      <M3Button
                        component="label"
                        variantType="secondary"
                        startIcon={
                          <Box component="img" src="/figma/icon-add-circle.svg" alt="" sx={{ width: 21, height: 21 }} />
                        }
                      >
                        Add a file
                        <input
                          type="file"
                          hidden
                          multiple
                          onChange={(e) => {
                            const files = Array.from(e.target.files ?? []);
                            if (files.length > 0) setStagedFiles((prev) => [...prev, ...files]);
                            e.target.value = "";
                          }}
                        />
                      </M3Button>
                    </Stack>
                  </Stack>
                ) : null}
              </Box>
            )}
          </>
        )}
      </Box>

      {isTeacherOrAdmin && (
        <BottomNavBar
          items={[
            {
              key: "assignment",
              label: "Assignment",
              icon: <EditOutlinedIcon sx={{ fontSize: 18 }} />,
              active: teacherTab === "assignment",
              onClick: () => setTeacherTab("assignment"),
            },
            {
              key: "submissions",
              label: "Submissions",
              icon: <GroupOutlinedIcon sx={{ fontSize: 18 }} />,
              active: teacherTab === "submissions",
              onClick: () => setTeacherTab("submissions"),
            },
          ]}
        />
      )}
    </MobileFrame>
  );
}
