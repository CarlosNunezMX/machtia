"use client";

import { useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, Checkbox, FormControlLabel, Stack, Typography } from "@mui/material";
import { api, errorMessage } from "@/lib/api/client";
import { tokens } from "@/lib/theme/theme";
import {
  FileListRow,
  HeroBanner,
  M3Button,
  M3FilledField,
  MobileFrame,
  getCourseVariantByUuid,
} from "@/components/ui/MachtiaUI";

export default function NewAssignmentPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const coursesList = useQuery({ queryKey: ["courses"], queryFn: () => api.courses.list() });
  const courseVariant = getCourseVariantByUuid(uuid, coursesList.data);

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueHour, setDueHour] = useState("23:59");
  const [body, setBody] = useState("");
  const [lateAllowed, setLateAllowed] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      let dueAtIso: string | null = null;
      if (dueDate) {
        const dt = new Date(`${dueDate}T${dueHour || "23:59"}`);
        if (dt.getTime() < Date.now()) {
          throw new Error("Due date cannot be in the past.");
        }
        dueAtIso = dt.toISOString();
      }
      const created = await api.assignments.create({
        courseUuid: uuid,
        title: title.trim(),
        body: body.trim(),
        dueAt: dueAtIso,
        lateSubmissionsAllowed: lateAllowed,
      });
      for (const file of queuedFiles) {
        await api.attachments.upload(uuid, created.uuid, file);
      }
      return created;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["assignments", uuid] });
      router.push(`/assignments/${created.uuid}`);
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(null);
    if (!title.trim()) {
      setErr("Assignment Title is required.");
      return;
    }
    create.mutate();
  };

  return (
    <MobileFrame bottomPadding={48}>
      <HeroBanner
        title={"Create an\nassignment"}
        subtitle="Please provide details of the assignment"
        variant={courseVariant}
        backHref={`/courses/${uuid}`}
      />

      <Box
        component="form"
        onSubmit={onSubmit}
        sx={{ px: "16px", pt: "29px", width: "100%", maxWidth: 780, mx: "auto" }}
      >
        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}

        <Box sx={{ display: "grid", gap: "8px" }}>
          <M3FilledField
            id="assignment-title"
            label="Assignment Title"
            placeholder="Vision document"
            required
            value={title}
            onChange={setTitle}
          />

          <Box sx={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: "8px" }}>
            <M3FilledField
              id="assignment-due-date"
              label="Due date"
              type="date"
              value={dueDate}
              onChange={setDueDate}
            />
            <M3FilledField
              id="assignment-due-hour"
              label="Due hour"
              type="time"
              value={dueHour}
              onChange={setDueHour}
            />
          </Box>

          <M3FilledField
            id="assignment-body"
            label="Assignment Description"
            placeholder="Instructions for students..."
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

        <M3Button type="submit" loading={create.isPending} sx={{ mt: "10px" }}>
          Create assignment
        </M3Button>
      </Box>
    </MobileFrame>
  );
}
