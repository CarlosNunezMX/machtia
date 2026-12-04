"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, CircularProgress, Stack, Typography } from "@mui/material";
import { api, downloadAttachment, errorMessage } from "@/lib/api/client";
import { tokens } from "@/lib/theme/theme";
import {
  FileListRow,
  HeroBanner,
  M3Button,
  M3FilledField,
  MobileFrame,
  StatusPill,
  UserAvatarBadge,
  getCourseVariantByUuid,
} from "@/components/ui/MachtiaUI";

export default function SubmissionGradePage() {
  const { uuid } = useParams<{ uuid: string }>();
  const qc = useQueryClient();

  const coursesList = useQuery({ queryKey: ["courses"], queryFn: () => api.courses.list() });
  const submission = useQuery({
    queryKey: ["submission", uuid],
    queryFn: () => api.submissions.get(uuid),
  });

  const assignment = useQuery({
    queryKey: ["assignment", submission.data?.assignmentUuid],
    enabled: !!submission.data?.assignmentUuid,
    queryFn: () => api.assignments.get(submission.data!.assignmentUuid),
  });

  const [gradeValue, setGradeValue] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (submission.data && submission.data.grade != null) {
      setGradeValue(String(submission.data.grade));
    }
  }, [submission.data]);

  const gradeMutation = useMutation({
    mutationFn: (value: number | null) => api.submissions.grade(uuid, { grade: value }),
    onSuccess: () => {
      setErr(null);
      setSaved(true);
      qc.invalidateQueries({ queryKey: ["submission", uuid] });
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const sub = submission.data;
  const courseVariant = getCourseVariantByUuid(sub?.courseUuid ?? uuid, coursesList.data);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(null);
    setSaved(false);
    const trimmed = gradeValue.trim();
    if (trimmed === "") {
      gradeMutation.mutate(null);
      return;
    }
    const num = Number(trimmed);
    if (Number.isNaN(num)) {
      setErr("Enter a valid numeric grade.");
      return;
    }
    gradeMutation.mutate(num);
  };

  const submittedTime = sub
    ? new Date(sub.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";

  return (
    <MobileFrame bottomPadding={48}>
      <HeroBanner
        title={"Submission\nDetails"}
        subtitle={assignment.data?.title}
        variant={courseVariant}
        backHref={sub ? `/assignments/${sub.assignmentUuid}` : "/submissions"}
      />

      <Box
        sx={{
          px: { xs: "16px", sm: "24px" },
          pt: "19px",
          width: "100%",
          maxWidth: 780,
          mx: "auto",
        }}
      >
        {submission.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage(submission.error)}
          </Alert>
        )}
        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}
        {saved && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Grade saved.
          </Alert>
        )}

        {submission.isLoading || !sub ? (
          <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
            <CircularProgress sx={{ color: tokens.inversePrimary }} />
          </Box>
        ) : (
          <Stack spacing="10px">
            {/* Student summary card */}
            <Box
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
              <Box sx={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                <UserAvatarBadge name={sub.ownerUuid} size={45} fontSize={18} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 18, fontWeight: 700, color: "#ffffff" }}>
                    Student {sub.ownerUuid.slice(0, 8)}
                  </Typography>
                  <Typography sx={{ fontSize: 10, color: tokens.mutedText }}>
                    Submitted at {submittedTime}
                  </Typography>
                </Box>
              </Box>

              <StatusPill
                label={sub.grade != null ? `${sub.grade}/10` : "Submitted"}
                tone="primary"
              />
            </Box>

            {/* Submitted files card */}
            <Box
              sx={{
                bgcolor: tokens.surfaceContainer,
                borderRadius: "5px",
                minHeight: 120,
                p: "18px",
              }}
            >
              {(sub.attachments ?? []).length === 0 ? (
                <Typography sx={{ fontSize: 13, color: tokens.onSurfaceVariant }}>
                  No files attached to this submission.
                </Typography>
              ) : (
                <Stack spacing="12px">
                  {sub.attachments.map((att) => (
                    <FileListRow
                      key={att.uuid}
                      name={att.name}
                      mime={att.mime}
                      onDownload={() => downloadAttachment(att.uuid, att.name)}
                    />
                  ))}
                </Stack>
              )}
            </Box>

            <Box component="form" onSubmit={onSubmit} sx={{ pt: "4px" }}>
              <M3FilledField
                id="submission-grade"
                label="Assignment Grade"
                type="number"
                step="0.1"
                min={0}
                max={100}
                placeholder="10"
                value={gradeValue}
                onChange={setGradeValue}
                endAdornment={
                  <Typography sx={{ fontSize: 16, fontWeight: 500, color: tokens.onSurfaceVariant }}>
                    /10
                  </Typography>
                }
              />

              <M3Button type="submit" loading={gradeMutation.isPending} sx={{ mt: "10px" }}>
                Grade
              </M3Button>
            </Box>
          </Stack>
        )}
      </Box>
    </MobileFrame>
  );
}
