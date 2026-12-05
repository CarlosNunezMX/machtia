"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { api, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { tokens } from "@/lib/theme/theme";
import {
  ExtendedFab,
  HeroBanner,
  M3Button,
  MobileFrame,
  StatusPill,
  UserAvatarBadge,
} from "@/components/ui/MachtiaUI";

export default function UsersPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [confirmDeleteUuid, setConfirmDeleteUuid] = useState<string | null>(null);
  const [form, setForm] = useState({
    email: "",
    name: "",
    password: "",
    type: "Student" as "Admin" | "Teacher" | "Student",
    organizationId: "",
  });

  const users = useQuery({
    queryKey: ["users"],
    enabled: user?.type === "Admin",
    queryFn: () => api.users.list(),
  });

  const create = useMutation({
    mutationFn: () => {
      const body: {
        email: string;
        name: string;
        password: string;
        type: "Admin" | "Teacher" | "Student";
        organizationId?: string;
      } = {
        email: form.email.trim(),
        name: form.name.trim(),
        password: form.password,
        type: form.type,
      };
      if (form.organizationId.trim()) body.organizationId = form.organizationId.trim();
      return api.users.create(body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      setOpen(false);
      setForm({ email: "", name: "", password: "", type: "Student", organizationId: "" });
    },
    onError: (e) => setErr(errorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (uuid: string) => api.users.delete(uuid),
    onSuccess: () => {
      setConfirmDeleteUuid(null);
      setListErr(null);
      qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e) => {
      setConfirmDeleteUuid(null);
      setListErr(errorMessage(e));
    },
  });

  return (
    <MobileFrame bottomPadding={110}>
      <HeroBanner
        title="Users"
        subtitle="Manage platform accounts"
        variant="profile"
        backHref="/courses"
      />

      <Box sx={{ px: { xs: "16px", sm: "24px", md: "32px", lg: "40px" }, pt: "24px" }}>
        {user?.type !== "Admin" ? (
          <Alert severity="warning">Admin access required.</Alert>
        ) : (
          <>
            {users.error && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(users.error)}</Alert>}
            {listErr && <Alert severity="error" sx={{ mb: 2 }}>{listErr}</Alert>}
            <Box
              sx={{
                display: "grid",
                gap: "10px",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                  lg: "repeat(3, minmax(0, 1fr))",
                },
              }}
            >
              {(users.data ?? []).map((u) => {
                if (confirmDeleteUuid === u.uuid) {
                  return (
                    <Box
                      key={u.uuid}
                      sx={{
                        bgcolor: tokens.surfaceContainer,
                        borderRadius: "5px",
                        minHeight: 75,
                        px: "20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Button
                        onClick={() => remove.mutate(u.uuid)}
                        disabled={remove.isPending}
                        sx={{ color: "#ffffff", fontSize: 15, fontWeight: 700, textTransform: "none", p: 0 }}
                      >
                        Delete
                      </Button>
                      <Button
                        onClick={() => setConfirmDeleteUuid(null)}
                        sx={{ color: "#ffffff", fontSize: 15, fontWeight: 700, textTransform: "none", p: 0 }}
                      >
                        Keep It
                      </Button>
                    </Box>
                  );
                }

                return (
                  <Box
                    key={u.uuid}
                    sx={{
                      bgcolor: tokens.surfaceContainer,
                      borderRadius: "5px",
                      minHeight: 75,
                      px: "14px",
                      py: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                      <UserAvatarBadge name={u.name} size={45} fontSize={18} />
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
                          {u.name}
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: 10,
                            color: tokens.mutedText,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {u.email}
                          {u.organizationId ? ` · ${u.organizationId}` : ""}
                          {u.isRoot ? " · Original admin" : ""}
                        </Typography>
                      </Box>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
                      <StatusPill
                        label={u.type}
                        tone={u.type === "Admin" ? "error" : u.type === "Teacher" ? "primary" : "muted"}
                      />
                      {!u.isRoot && (
                        <Box
                          component="button"
                          type="button"
                          aria-label={`Remove ${u.name}`}
                          onClick={() => {
                            setListErr(null);
                            setConfirmDeleteUuid(u.uuid);
                          }}
                          sx={{
                            border: 0,
                            bgcolor: "transparent",
                            p: "6px",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: 1,
                            "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
                          }}
                        >
                          <Box component="img" src="/figma/icon-trash.svg" alt="" sx={{ width: 16, height: 18 }} />
                        </Box>
                      )}
                    </Stack>
                  </Box>
                );
              })}
              {!users.isLoading && (users.data ?? []).length === 0 && (
                <Typography
                  sx={{
                    gridColumn: "1 / -1",
                    color: tokens.onSurfaceVariant,
                    textAlign: "center",
                    py: 4,
                  }}
                >
                  No users found.
                </Typography>
              )}
            </Box>

            <ExtendedFab
              label="Create user"
              icon={<AddIcon sx={{ fontSize: 20 }} />}
              onClick={() => {
                setErr(null);
                setOpen(true);
              }}
            />
          </>
        )}
      </Box>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { bgcolor: tokens.surfaceContainer, color: "#ffffff", borderRadius: "16px" } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Create user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {err && <Alert severity="error">{err}</Alert>}
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              fullWidth
            />
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              fullWidth
            />
            <TextField
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              fullWidth
            />
            <TextField
              select
              label="Role"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as "Admin" | "Teacher" | "Student" })}
              fullWidth
            >
              {["Admin", "Teacher", "Student"].map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Organization ID (optional)"
              value={form.organizationId}
              onChange={(e) => setForm({ ...form, organizationId: e.target.value })}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <M3Button variantType="secondary" onClick={() => setOpen(false)}>
            Cancel
          </M3Button>
          <M3Button
            loading={create.isPending}
            onClick={() => {
              setErr(null);
              create.mutate();
            }}
          >
            Create
          </M3Button>
        </DialogActions>
      </Dialog>
    </MobileFrame>
  );
}
