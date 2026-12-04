"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, Checkbox, CircularProgress, FormControlLabel, Stack, Typography } from "@mui/material";
import { api, downloadAttachment, errorMessage } from "@/lib/api/client";
import { tokens } from "@/lib/theme/theme";
import {
  FileListRow,
  HeroBanner,
  M3Button,
  M3FilledField,
  MobileFrame,
  getCourseVariantByUuid,
} from "@/components/ui/MachtiaUI";

export default function EditAssignmentPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const coursesList = useQuery({ queryKey: ["courses"], queryFn: () => api.courses.list() });
  const assignment = useQuery({ queryKey: ["assignment", uuid], queryFn: () => api.assignments.get(uuid) });

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueHour, setDueHour] = useState("23:59");
  const [body, setBody] = useState("");
  const [lateAllowed, setLateAllowed] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const a = assignment.data;
    if (!a) return;
    setTitle(a.title);
    setBody(a.body);
    setLateAllowed(a.lateSubmissionsAllowed);
    if (a.dueAt) {
      const d = new Date(a.dueAt);
      const localDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
      setDueDate(localDate.slice(0, 10));
      setDueHour(localDate.slice(11, 16));
    }
  }, [assignment.data]);

  const removeAttachment = useMutation({
    mutationFn: (attUuid: string) => api.attachments.delete(attUuid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assignment", uuid] }),
    onError: (e) => setErr(errorMessage(e)),
  });

  const update = useMutation({
    mutationFn: async () => {
      const a = assignment.data;
      if (!a) throw new Error("Assignment not loaded");
      const dueAtIso = dueDate ? new Date(`${dueDate}T${dueHour || "23:59"}`).toISOString() : null;
      await api.assignments.update(uuid, {
        title: title.trim(),
        body: body.trim(),
        dueAt: dueAtIso,
        lateSubmissionsAllowed: lateAllowed,
      });
      for (const file of queuedFiles) {
        await api.attachments.upload(a.courseUuid, uuid, file);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assignment", uuid] });
      router.push(`/assignments/${uuid}`);
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const courseVariant = getCourseVariantByUuid(assignment.data?.courseUuid ?? uuid, coursesList.data);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(null);
    update.mutate();
  };

  return (
    <MobileFrame bottomPadding={48}>
      <HeroBanner
        title={"Edit\nAssignment"}
        subtitle="Please provide details of the assignment"
        variant={courseVariant}
        backHref={`/assignments/${uuid}`}
      />

      <Box
        sx={{
          px: "16px",
          pt: "29px",
          width: "100%",
          maxWidth: 780,
          mx: "auto",
        }}
      >
        {assignment.isLoading ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
            <CircularProgress sx={{ color: tokens.inversePrimary }} />
          </Box>
        ) : (
          <Box component="form" onSubmit={onSubmit}>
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

            <Box sx={{ display: "grid", gap: "8px" }}>
              <M3FilledField
                id="edit-assignment-title"
                label="Assignment Title"
                required
                value={title}
                onChange={setTitle}
              />

              <Box sx={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: "8px" }}>
                <M3FilledField
                  id="edit-assignment-due-date"
                  label="Due date"
                  type="date"
                  value={dueDate}
                  onChange={setDueDate}
                />
                <M3FilledField
                  id="edit-assignment-due-hour"
                  label="Due hour"
                  type="time"
                  value={dueHour}
                  onChange={setDueHour}
                />
              </Box>

              <M3FilledField
                id="edit-assignment-body"
                label="Assignment Description"
                multiline
                rows={8}
                required
                value={body}
                onChange={setBody}
              />
            </Box>

            <Typography sx={{ fontSize: 20, fontWeight: 600, color: "#ffffff", mt: "20px", mb: "8px" }}>
              Teacher Attachments
            </Typography>

            <Box
              sx={{
                bgcolor: tokens.surfaceContainer,
                borderRadius: "8px",
                p: "16px",
              }}
            >
              <Stack spacing={1.5}>
                {(assignment.data?.attachments ?? []).map((att) => (
                  <FileListRow
                    key={att.uuid}
                    name={att.name}
                    mime={att.mime}
                    onDownload={() => downloadAttachment(att.uuid, att.name)}
                    onRemove={() => removeAttachment.mutate(att.uuid)}
                  />
                ))}

                {queuedFiles.map((file, idx) => (
                  <FileListRow
                    key={`${file.name}-${idx}`}
                    name={file.name}
                    mime={file.type}
                    onRemove={() => setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))}
                  />
                ))}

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
                      if (files.length > 0) setQueuedFiles((prev) => [...prev, ...files]);
                      e.target.value = "";
                    }}
                  />
                </M3Button>
              </Stack>
            </Box>

            <FormControlLabel
              sx={{ mt: "12px", ml: 0 }}
              control={
                <Checkbox
                  checked={lateAllowed}
                  onChange={(e) => setLateAllowed(e.target.checked)}
                  sx={{
                    color: tokens.onSurfaceVariant,
                    "&.Mui-checked": { color: tokens.inversePrimary },
                  }}
                />
              }
              label={
                <Typography sx={{ fontSize: 16, fontWeight: 500, color: "#ffffff" }}>
                  Allow late submissions
                </Typography>
              }
            />

            <M3Button type="submit" loading={update.isPending} sx={{ mt: "10px" }}>
              Update assignment
            </M3Button>
          </Box>
        )}
      </Box>
    </MobileFrame>
  );
}
