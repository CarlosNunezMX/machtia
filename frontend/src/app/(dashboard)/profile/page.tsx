"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert, Box, Button, Typography } from "@mui/material";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import { HeroBanner, M3Button, M3FilledField, MobileFrame, UserAvatarBadge } from "@/components/ui/MachtiaUI";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState<{ severity: "info" | "error"; text: string } | null>(null);

  if (!user) return null;

  const idLabel = user.type === "Teacher" ? "Teacher ID" : user.type === "Admin" ? "Admin ID" : "Student ID";
  const displayId = user.organizationId || user.uuid.slice(0, 9);

  const onSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      setNotice({ severity: "error", text: "New password and confirmation do not match." });
      return;
    }
    setNotice({
      severity: "info",
      text: "Profile and password updates must be changed by a system administrator on this server.",
    });
  };

  return (
    <MobileFrame>
      <HeroBanner
        title={"Profile\nSettings"}
        subtitle="Machtia CUCEI"
        variant="profile"
        backHref="/courses"
      />

      <Box
        sx={{
          px: { xs: "16px", sm: "24px" },
          pt: "32px",
          pb: 4,
          width: "100%",
          maxWidth: 760,
          mx: "auto",
        }}
      >
        {/* Account card */}
        <Box
          sx={{
            bgcolor: tokens.surfaceContainer,
            borderRadius: "5px",
            height: 75,
            px: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            <UserAvatarBadge name={user.name} size={45} fontSize={20} />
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
                {user.name}
              </Typography>
              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 400,
                  color: tokens.mutedText,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user.email}
              </Typography>
            </Box>
          </Box>

          <Button
            type="button"
            onClick={logout}
            sx={{
              minWidth: 60,
              height: 20,
              px: "10px",
              borderRadius: "5px",
              bgcolor: tokens.error,
              color: "#ffffff",
              fontSize: 10,
              fontWeight: 600,
              textTransform: "none",
              flexShrink: 0,
              "&:hover": { bgcolor: "#c93229" },
            }}
          >
            Log Out
          </Button>
        </Box>

        {user.type === "Admin" && (
          <M3Button
            component={Link}
            href="/users"
            variantType="secondary"
            sx={{ mt: 2 }}
          >
            Manage Users
          </M3Button>
        )}

        {notice && (
          <Alert
            severity={notice.severity}
            sx={{
              mt: 2,
              bgcolor: notice.severity === "error" ? "#2b171b" : "#241d35",
              color: notice.severity === "error" ? "#ffb4ab" : tokens.onPrimaryContainer,
              border: `1px solid ${notice.severity === "error" ? "#8c1d18" : tokens.primaryContainer}`,
              "& .MuiAlert-icon": {
                color: notice.severity === "error" ? "#ffb4ab" : tokens.inversePrimary,
              },
            }}
          >
            {notice.text}
          </Alert>
        )}

        <Box component="form" onSubmit={onSave}>
          <Typography
            sx={{
              mt: "24px",
              mb: "8px",
              fontSize: 24,
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            Your profile
          </Typography>
          <Box sx={{ display: "grid", gap: "8px" }}>
            <M3FilledField
              id="profile-name"
              label="Full Name"
              value={fullName || user.name}
              onChange={setFullName}
            />
            <M3FilledField
              id="profile-id"
              label={idLabel}
              value={displayId}
              readOnly
            />
            <M3FilledField
              id="profile-email"
              label="Email"
              value={user.email}
              readOnly
            />
          </Box>

          <Typography
            sx={{
              mt: "22px",
              mb: "8px",
              fontSize: 24,
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            Passwords
          </Typography>
          <Box sx={{ display: "grid", gap: "8px" }}>
            <M3FilledField
              id="profile-current-pw"
              label="Current password"
              type="password"
              placeholder="*************"
              value={currentPassword}
              onChange={setCurrentPassword}
            />
            <M3FilledField
              id="profile-new-pw"
              placeholder="New password"
              type="password"
              value={newPassword}
              onChange={setNewPassword}
            />
            <M3FilledField
              id="profile-confirm-pw"
              placeholder="Confirm password"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
            />
          </Box>

          <M3Button type="submit" sx={{ mt: "12px" }}>
            Save preferences
          </M3Button>
        </Box>
      </Box>
    </MobileFrame>
  );
}
