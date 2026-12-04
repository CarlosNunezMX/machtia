"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert, Box, Typography } from "@mui/material";
import { ApiRequestError, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import { HeroBanner, M3Button, M3FilledField, MobileFrame } from "@/components/ui/MachtiaUI";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 401 || err.status === 404)) {
        setError("Email or password is incorrect.");
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileFrame>
      <HeroBanner
        title="Sign In"
        subtitle="Provide your credentials to Sign In"
        variant="purple"
      />

      <Box
        component="form"
        onSubmit={onSubmit}
        aria-busy={loading}
        sx={{
          px: "16px",
          pt: "29px",
          pb: 4,
          width: "100%",
          maxWidth: 600,
          mx: "auto",
        }}
      >
        {error && (
          <Alert
            severity="error"
            role="alert"
            sx={{
              mb: 1.5,
              bgcolor: "#2b171b",
              color: "#ffb4ab",
              border: "1px solid #8c1d18",
              "& .MuiAlert-icon": { color: "#ffb4ab" },
            }}
          >
            {error}
          </Alert>
        )}

        <Box sx={{ display: "grid", gap: "8px" }}>
          <M3FilledField
            id="login-email"
            name="email"
            label="Email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={setEmail}
          />
          <M3FilledField
            id="login-password"
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            minLength={8}
            required
            value={password}
            onChange={setPassword}
          />
        </Box>

        <M3Button type="submit" loading={loading} sx={{ mt: "14px" }}>
          {loading ? "Signing In…" : "Sign In"}
        </M3Button>

        <Typography
          sx={{
            mt: "18px",
            fontSize: 16,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          Don’t have an account?{" "}
          <Box
            component={Link}
            href="/signup"
            sx={{
              color: tokens.inversePrimary,
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            Create One
          </Box>
        </Typography>
      </Box>
    </MobileFrame>
  );
}
