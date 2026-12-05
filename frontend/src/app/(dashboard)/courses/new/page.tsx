"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, Checkbox, FormControlLabel, Typography } from "@mui/material";
import { api, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import { HeroBanner, M3Button, M3FilledField, MobileFrame } from "@/components/ui/MachtiaUI";

export default function NewCoursePage() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();

  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);

  const [name, setName] = useState("");
  const [section, setSection] = useState("D10");
  const [weekdays, setWeekdays] = useState("Sat");
  const [startTime, setStartTime] = useState("11:00");
  const [endTime, setEndTime] = useState("13:00");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextMonth);
  const [description, setDescription] = useState("");
  const [everyoneCanJoin, setEveryoneCanJoin] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () =>
      api.courses.create({
        name: name.trim(),
        description: description.trim() || `${section.trim()} | ${weekdays.trim()} ${startTime}-${endTime}`,
        openEnrollment: everyoneCanJoin,
        startDate,
        endDate,
        schedule:
          section.trim() || weekdays.trim()
            ? [
                {
                  classroom: section.trim() || "TBD",
                  weekdays: weekdays.trim() || "Mon",
                  start: startTime || "09:00",
                  end: endTime || "11:00",
                },
              ]
            : [],
      }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["courses"] });
      router.push(`/courses/${created.uuid}`);
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  if (!user) return null;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(null);
    if (!name.trim()) {
      setErr("Course Name is required.");
      return;
    }
    create.mutate();
  };

  return (
    <MobileFrame>
      <HeroBanner
        title="Create a course"
        subtitle="Provide the following information to create a new course"
        variant="purple"
        backHref="/courses"
      />

      <Box
        component="form"
        onSubmit={onSubmit}
        sx={{ px: "16px", pt: "29px", pb: 4, width: "100%", maxWidth: 760, mx: "auto" }}
      >
        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}

        <Box sx={{ display: "grid", gap: "8px" }}>
          <M3FilledField
            id="course-name"
            label="Course Name"
            placeholder="Software Engineering"
            required
            value={name}
            onChange={setName}
          />

          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <M3FilledField
              id="course-section"
              label="Course Section"
              placeholder="D10"
              value={section}
              onChange={setSection}
            />
            <M3FilledField
              id="course-weekdays"
              label="Weekdays"
              placeholder="Sat"
              value={weekdays}
              onChange={setWeekdays}
            />
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <M3FilledField
              id="course-start-time"
              label="Start hour"
              type="time"
              value={startTime}
              onChange={setStartTime}
            />
            <M3FilledField
              id="course-end-time"
              label="End hour"
              type="time"
              value={endTime}
              onChange={setEndTime}
            />
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <M3FilledField
              id="course-start-date"
              label="Start date"
              type="date"
              required
              value={startDate}
              onChange={setStartDate}
            />
            <M3FilledField
              id="course-end-date"
              label="End date"
              type="date"
              required
              value={endDate}
              onChange={setEndDate}
            />
          </Box>

          <M3FilledField
            id="course-teacher"
            label="Course Teacher"
            value={user.name}
            readOnly
          />

          <M3FilledField
            id="course-description"
            label="Description"
            placeholder="Course details..."
            multiline
            rows={3}
            value={description}
            onChange={setDescription}
          />
        </Box>

        <FormControlLabel
          sx={{ mt: "12px", ml: 0, color: "#ffffff" }}
          control={
            <Checkbox
              checked={everyoneCanJoin}
              onChange={(e) => setEveryoneCanJoin(e.target.checked)}
              sx={{
                color: tokens.onSurfaceVariant,
                "&.Mui-checked": { color: tokens.inversePrimary },
              }}
            />
          }
          label={
            <Typography sx={{ fontSize: 16, fontWeight: 500, color: "#ffffff" }}>
              Everyone can join?
            </Typography>
          }
        />

        <M3Button type="submit" loading={create.isPending} sx={{ mt: "14px" }}>
          Create Course
        </M3Button>
      </Box>
    </MobileFrame>
  );
}
