"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert, Box, Typography } from "@mui/material";
import { tokens } from "@/lib/theme/theme";
import { HeroBanner, M3Button, M3FilledField, MobileFrame } from "@/components/ui/MachtiaUI";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(
      "Public self-registration is currently disabled. Ask your institution administrator to create an account for you, then sign in.",
    );
  };

  return (
    <MobileFrame>
      <HeroBanner
        title="Sign Up"
        subtitle="Fill the following fields to sign up"
        variant="purple"
        backHref="/login"
      />

      <Box
        component="form"
        onSubmit={onSubmit}
        sx={{ px: "16px", pt: "38px", pb: 4, width: "100%", maxWidth: 600, mx: "auto" }}
      >
        {notice && (
          <Alert
            severity="info"
            sx={{
              mb: 2,
              bgcolor: "#241d35",
              color: tokens.onPrimaryContainer,
              border: `1px solid ${tokens.primaryContainer}`,
              "& .MuiAlert-icon": { color: tokens.inversePrimary },
            }}
          >
            {notice}
          </Alert>
        )}

        <Box sx={{ display: "grid", gap: "8px" }}>
          <M3FilledField
            id="signup-name"
            name="name"
            label="Full Name"
            required
            value={name}
            onChange={setName}
          />
          <M3FilledField
            id="signup-email"
            name="email"
            label="Email"
            type="email"
            required
            value={email}
            onChange={setEmail}
          />
          <M3FilledField
            id="signup-student-id"
            name="organizationId"
            label="Student ID"
            value={studentId}
            onChange={setStudentId}
          />
          <M3FilledField
            id="signup-password"
            name="password"
            label="Password"
            type="password"
            minLength={8}
            required
            value={password}
            onChange={setPassword}
          />
        </Box>

        <M3Button type="submit" sx={{ mt: "14px" }}>
          Sign Up
        </M3Button>

        <Typography
          sx={{
            mt: "18px",
            fontSize: 16,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          Do you have an account?{" "}
          <Box
            component={Link}
            href="/login"
            sx={{
              color: tokens.inversePrimary,
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            Sign In
          </Box>
        </Typography>
      </Box>
    </MobileFrame>
  );
}
