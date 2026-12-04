"use client";

import React, { type ReactNode } from "react";
import { Box, Button, CircularProgress, Typography, type ButtonProps } from "@mui/material";
import Link from "next/link";
import { tokens } from "@/lib/theme/theme";
import type { Course } from "@/lib/api/client";

export type CourseColorVariant = "red" | "brown" | "green";

export function getCourseVariant(index: number): CourseColorVariant {
  const order: CourseColorVariant[] = ["red", "brown", "green"];
  return order[((index % 3) + 3) % 3];
}

export function getCourseVariantByUuid(uuid: string, list?: Course[]): CourseColorVariant {
  if (list && list.length > 0) {
    const idx = list.findIndex((c) => c.uuid === uuid);
    if (idx >= 0) return getCourseVariant(idx);
  }
  let hash = 0;
  for (let i = 0; i < uuid.length; i += 1) {
    hash = (hash * 31 + uuid.charCodeAt(i)) | 0;
  }
  return getCourseVariant(Math.abs(hash));
}

export function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning!";
  if (hour < 18) return "Good afternoon!";
  return "Good evening!";
}

export function formatScheduleSummary(course: Course): string {
  if (course.schedule && course.schedule.length > 0) {
    const s = course.schedule[0];
    return `${s.classroom} | ${s.weekdays} ${s.start}-${s.end}`;
  }
  return course.description || "Course";
}

export function formatDueLabel(dueAt: string | null | undefined, prefix = "Due"): string {
  if (!dueAt) return "No due date";
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return "No due date";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDue = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

  if (diffDays === 0) return `${prefix} Today at ${time}`;
  if (diffDays === 1) return `${prefix} Tomorrow at ${time}`;
  if (diffDays === -1) return `${prefix} Yesterday at ${time}`;
  const datePart = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${prefix} ${datePart} at ${time}`;
}

export function formatFileKind(name: string, mime?: string): string {
  const ext = name.split(".").pop()?.toUpperCase();
  if (ext === "PDF" || mime === "application/pdf") return "PDF File";
  if (mime?.startsWith("image/")) return `${ext || "Image"} Image`;
  if (ext && ext.length <= 5) return `${ext} File`;
  return "Attachment";
}

export const frameMaxWidth = {
  xs: "100%",
  sm: 720,
  md: 960,
  lg: 1120,
} as const;

export function MobileFrame({
  children,
  bottomPadding = 32,
}: {
  children: ReactNode;
  bottomPadding?: number;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        minHeight: "100dvh",
        bgcolor: tokens.surface,
        color: tokens.onSurface,
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: "100%",
          maxWidth: frameMaxWidth,
          minHeight: "100dvh",
          bgcolor: tokens.surface,
          pb: `${bottomPadding}px`,
          overflowX: "hidden",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export function UserAvatarBadge({
  name,
  size = 45,
  fontSize = 18,
}: {
  name?: string | null;
  size?: number;
  fontSize?: number;
}) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: "50%",
        bgcolor: tokens.primary,
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 700,
        fontSize,
        flexShrink: 0,
        letterSpacing: "0.02em",
        userSelect: "none",
      }}
    >
      {getInitials(name)}
    </Box>
  );
}

export function StylizedProfileAvatar({ name, size = 44 }: { name?: string | null; size?: number }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #b8d8ff 0%, #86b9ff 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        position: "relative",
        overflow: "hidden",
        border: "1.5px solid rgba(255,255,255,0.18)",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#1f1d2b",
          fontWeight: 900,
          fontSize: Math.round(size * 0.38),
        }}
      >
        {getInitials(name)}
      </Box>
    </Box>
  );
}

export function GreetingHeader({
  name,
  userType,
}: {
  name: string;
  userType?: "Admin" | "Teacher" | "Student";
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        px: { xs: "24px", sm: "32px", md: "40px" },
        pt: { xs: "40px", sm: "52px" },
        pb: { xs: "24px", sm: "28px" },
      }}
    >
      <Box
        component={Link}
        href="/profile"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "18px",
          textDecoration: "none",
          color: "inherit",
          minWidth: 0,
          flex: 1,
          borderRadius: 2,
          "&:hover .greeting-name": { color: tokens.inversePrimary },
        }}
      >
        <StylizedProfileAvatar name={name} size={44} />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            className="greeting-name"
            sx={{
              fontSize: { xs: 26, sm: 32, md: 36 },
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              color: "#ffffff",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              transition: "color 150ms ease",
            }}
          >
            {name}
          </Typography>
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 500,
              lineHeight: 1.25,
              color: tokens.mutedText,
              mt: "2px",
            }}
          >
            {getGreeting()}
          </Typography>
        </Box>
      </Box>

      {userType === "Admin" && (
        <Button
          component={Link}
          href="/users"
          size="small"
          sx={{
            bgcolor: tokens.secondaryContainer,
            color: tokens.onSecondaryContainer,
            borderRadius: "100px",
            px: 1.5,
            py: 0.5,
            fontSize: 12,
            fontWeight: 700,
            flexShrink: 0,
            "&:hover": { bgcolor: "#59526a" },
          }}
        >
          Users
        </Button>
      )}
    </Box>
  );
}

const heroBgByVariant: Record<"purple" | "profile" | "enroll" | CourseColorVariant, {
  bg: string;
  src?: string;
  customBg?: boolean;
}> = {
  purple: { bg: "#5d4497", src: "/figma/login-hero.svg" },
  profile: { bg: "#5d4497", src: "/figma/profile-hero.svg" },
  enroll: { bg: "#5d4497", src: "/figma/enrollment-hero.svg" },
  red: { bg: "#a82039", src: "/figma/course-hero-red.svg" },
  brown: { bg: "#604a33", src: "/figma/course-card-brown.svg" },
  green: { bg: "#4c6333", customBg: true },
};

export function HeroBanner({
  title,
  subtitle,
  variant = "purple",
  backHref,
  onBack,
  rightAction,
}: {
  title: string;
  subtitle?: string;
  variant?: "purple" | "profile" | "enroll" | CourseColorVariant;
  backHref?: string;
  onBack?: () => void;
  rightAction?: ReactNode;
}) {
  const cfg = heroBgByVariant[variant];

  return (
    <Box
      component="header"
      sx={{
        position: "relative",
        width: "100%",
        minHeight: { xs: 180, sm: 211 },
        height: { xs: "auto", sm: 211, md: 230 },
        borderBottomLeftRadius: "16px",
        borderBottomRightRadius: "16px",
        overflow: "hidden",
        bgcolor: cfg.bg,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        px: { xs: "15px", sm: "24px", md: "32px" },
        pt: { xs: "56px", sm: 0 },
        pb: { xs: "22px", sm: "22px", md: "28px" },
      }}
    >
      {cfg.src && (
        <Box
          component="img"
          src={cfg.src}
          alt=""
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            pointerEvents: "none",
          }}
        />
      )}

      {cfg.customBg && (
        <Box
          component="img"
          src="/figma/course-card-green-vector.svg"
          alt=""
          aria-hidden="true"
          sx={{
            position: "absolute",
            right: -12,
            bottom: -14,
            width: 145,
            height: 118,
            mixBlendMode: "multiply",
            pointerEvents: "none",
          }}
        />
      )}

      {(backHref || onBack || rightAction) && (
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: "18px",
            pt: "18px",
            zIndex: 2,
          }}
        >
          {backHref ? (
            <Box
              component={Link}
              href={backHref}
              aria-label="Back"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                ml: "-7px",
                mt: "-7px",
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(255,255,255,0.14)" },
              }}
            >
              <Box component="img" src="/figma/icon-back-arrow.svg" alt="" sx={{ width: 18, height: 17 }} />
            </Box>
          ) : onBack ? (
            <Box
              component="button"
              type="button"
              onClick={onBack}
              aria-label="Back"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                ml: "-7px",
                mt: "-7px",
                border: 0,
                bgcolor: "transparent",
                cursor: "pointer",
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(255,255,255,0.14)" },
              }}
            >
              <Box component="img" src="/figma/icon-back-arrow.svg" alt="" sx={{ width: 18, height: 17 }} />
            </Box>
          ) : (
            <span />
          )}

          {rightAction ?? null}
        </Box>
      )}

      <Box sx={{ position: "relative", zIndex: 1, maxWidth: { xs: "100%", sm: "72%" } }}>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 28, sm: 32, md: 38 },
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: "#ffffff",
            wordBreak: "break-word",
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            sx={{
              fontSize: 15,
              fontWeight: 400,
              lineHeight: 1.25,
              color: tokens.onSurfaceVariant,
              mt: "4px",
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export function CourseBannerCard({
  course,
  variant,
  subtitle,
  href,
}: {
  course: Course;
  variant: CourseColorVariant;
  subtitle: string;
  href: string;
}) {
  const cardConfig: Record<CourseColorVariant, { bg: string; img?: string }> = {
    red: { bg: "#a82039", img: "/figma/course-card-red.svg" },
    brown: { bg: "#604a33", img: "/figma/course-card-brown.svg" },
    green: { bg: "#4c6333" },
  };
  const cfg = cardConfig[variant];

  return (
    <Box
      component={Link}
      href={href}
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: "100%",
        height: 211,
        borderRadius: "16px",
        overflow: "hidden",
        bgcolor: cfg.bg,
        textDecoration: "none",
        px: "23px",
        transition: "transform 150ms ease, filter 150ms ease",
        "&:hover": { filter: "brightness(1.06)" },
        "&:active": { transform: "scale(0.99)" },
      }}
    >
      {cfg.img ? (
        <Box
          component="img"
          src={cfg.img}
          alt=""
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            pointerEvents: "none",
          }}
        />
      ) : (
        <Box
          component="img"
          src="/figma/course-card-green-vector.svg"
          alt=""
          aria-hidden="true"
          sx={{
            position: "absolute",
            right: -12,
            bottom: -14,
            width: 135,
            height: 109,
            mixBlendMode: "multiply",
            pointerEvents: "none",
          }}
        />
      )}

      <Box sx={{ position: "relative", zIndex: 1, maxWidth: "70%" }}>
        <Typography
          sx={{
            fontSize: 32,
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: "#ffffff",
            wordBreak: "break-word",
          }}
        >
          {course.name}
        </Typography>
        <Typography
          sx={{
            fontSize: 15,
            fontWeight: 400,
            lineHeight: 1.25,
            color: tokens.onSurfaceVariant,
            mt: "6px",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {subtitle}
        </Typography>
      </Box>
    </Box>
  );
}

export function M3FilledField({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  readOnly,
  disabled,
  minLength,
  multiline,
  rows = 6,
  endAdornment,
  autoComplete,
  name,
  min,
  max,
  step,
}: {
  id?: string;
  label?: string;
  value: string;
  onChange?: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  minLength?: number;
  multiline?: boolean;
  rows?: number;
  endAdornment?: ReactNode;
  autoComplete?: string;
  name?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
}) {
  return (
    <Box
      component="label"
      htmlFor={id}
      sx={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: label ? "flex-start" : "center",
        minHeight: multiline ? undefined : 64,
        px: "12px",
        py: label ? "9px" : "12px",
        bgcolor: tokens.surfaceContainer,
        borderBottom: "1.5px solid #ffffff",
        transition: "border-color 150ms ease",
        "&:focus-within": { borderBottomColor: tokens.inversePrimary },
      }}
    >
      {label && (
        <Typography
          component="span"
          sx={{
            color: tokens.onSurfaceVariant,
            fontSize: 15,
            fontWeight: 500,
            lineHeight: "18px",
            mb: "2px",
          }}
        >
          {label}
        </Typography>
      )}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {multiline ? (
          <Box
            component="textarea"
            id={id}
            name={name}
            rows={rows}
            required={required}
            readOnly={readOnly}
            disabled={disabled}
            placeholder={placeholder}
            value={value}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange?.(e.target.value)}
            sx={{
              width: "100%",
              minWidth: 0,
              p: 0,
              border: 0,
              outline: 0,
              resize: "vertical",
              bgcolor: "transparent",
              color: readOnly ? tokens.onSurfaceVariant : "#ffffff",
              font: "500 16px/22px Inter, Arial, sans-serif",
              "&::placeholder": { color: tokens.onSurfaceVariant, opacity: 1 },
            }}
          />
        ) : (
          <Box
            component="input"
            id={id}
            name={name}
            type={type}
            required={required}
            readOnly={readOnly}
            disabled={disabled}
            minLength={minLength}
            autoComplete={autoComplete}
            placeholder={placeholder}
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange?.(e.target.value)}
            sx={{
              width: "100%",
              minWidth: 0,
              p: 0,
              border: 0,
              outline: 0,
              bgcolor: "transparent",
              color: readOnly ? tokens.onSurfaceVariant : "#ffffff",
              font: "500 20px/24px Inter, Arial, sans-serif",
              colorScheme: "dark",
              "&::placeholder": { color: tokens.onSurfaceVariant, opacity: 0.9 },
            }}
          />
        )}
        {endAdornment}
      </Box>
    </Box>
  );
}

export function M3Button({
  variantType = "primary",
  loading = false,
  children,
  sx,
  ...props
}: ButtonProps & {
  variantType?: "primary" | "secondary" | "danger";
  loading?: boolean;
}) {
  const palette = {
    primary: {
      bgcolor: tokens.primaryContainer,
      color: tokens.onPrimaryContainer,
      hover: "#5b419b",
    },
    secondary: {
      bgcolor: tokens.secondaryContainer,
      color: tokens.onSecondaryContainer,
      hover: "#585168",
    },
    danger: {
      bgcolor: tokens.error,
      color: "#ffffff",
      hover: "#c93229",
    },
  }[variantType];

  return (
    <Button
      variant="contained"
      disabled={loading || props.disabled}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : props.startIcon}
      sx={{
        width: "100%",
        minHeight: 47,
        borderRadius: "8px",
        bgcolor: palette.bgcolor,
        color: palette.color,
        fontSize: 16,
        fontWeight: 700,
        lineHeight: "19px",
        textTransform: "none",
        boxShadow: "none",
        "&:hover": { bgcolor: palette.hover, boxShadow: "none" },
        "&.Mui-disabled": { bgcolor: palette.bgcolor, color: palette.color, opacity: 0.6 },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Button>
  );
}

export function StatusPill({
  label,
  tone = "primary",
}: {
  label: string;
  tone?: "primary" | "error" | "muted";
}) {
  const bgcolor =
    tone === "error"
      ? tokens.error
      : tone === "muted"
        ? tokens.surfaceVariant
        : tokens.primary;

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 60,
        height: 20,
        px: "8px",
        borderRadius: "5px",
        bgcolor,
        color: "#ffffff",
        fontSize: 10,
        fontWeight: 500,
        lineHeight: 1,
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      {label}
    </Box>
  );
}

export type BottomNavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  onClick?: () => void;
  href?: string;
};

export function BottomNavBar({ items }: { items: BottomNavItem[] }) {
  return (
    <Box
      component="nav"
      sx={{
        position: "fixed",
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: { xs: "100%", sm: 720, md: 640 },
        height: { xs: 88, sm: 96 },
        bgcolor: tokens.surfaceContainer,
        borderTopLeftRadius: "14px",
        borderTopRightRadius: "14px",
        boxShadow: "0px -3px 4px 1px #1e1e1e",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: { xs: "12px", sm: "24px", md: "32px" },
        pb: "env(safe-area-inset-bottom)",
        zIndex: 20,
      }}
    >
      {items.map((item) => {
        const content = (
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: { xs: "6px", sm: "8px" },
              height: 40,
              minWidth: 0,
              px: { xs: "10px", sm: "16px" },
              borderRadius: "100px",
              bgcolor: item.active ? "#332d41" : "transparent",
              color: item.active ? tokens.onSecondaryContainer : tokens.onSurfaceVariant,
              fontSize: { xs: 13, sm: 14 },
              fontWeight: 500,
              letterSpacing: "0.01em",
              transition: "background-color 150ms ease, color 150ms ease",
              whiteSpace: "nowrap",
              "&:hover": {
                bgcolor: item.active ? "#3d364d" : "rgba(255,255,255,0.06)",
              },
            }}
          >
            {item.icon}
            <Box
              component="span"
              sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}
            >
              {item.label}
            </Box>
          </Box>
        );

        if (item.href) {
          return (
            <Box
              key={item.key}
              component={Link}
              href={item.href}
              sx={{ textDecoration: "none", minWidth: 0, maxWidth: "50%" }}
            >
              {content}
            </Box>
          );
        }

        return (
          <Box
            key={item.key}
            component="button"
            type="button"
            onClick={item.onClick}
            sx={{
              border: 0,
              p: 0,
              bgcolor: "transparent",
              cursor: "pointer",
              minWidth: 0,
              maxWidth: "50%",
            }}
          >
            {content}
          </Box>
        );
      })}
    </Box>
  );
}

export function ExtendedFab({
  label,
  icon,
  href,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const sx = {
    position: "fixed" as const,
    bottom: { xs: 104, sm: 112 },
    right: {
      xs: 16,
      sm: "max(16px, calc((100vw - 720px) / 2 + 16px))",
      md: "max(16px, calc((100vw - 960px) / 2 + 16px))",
      lg: "max(16px, calc((100vw - 1120px) / 2 + 16px))",
    },
    height: 56,
    px: "18px",
    borderRadius: "16px",
    bgcolor: tokens.primaryContainer,
    color: tokens.onPrimaryContainer,
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
    fontSize: 16,
    fontWeight: 500,
    textDecoration: "none",
    border: 0,
    cursor: "pointer",
    boxShadow: "0px 4px 8px 3px rgba(0, 0, 0, 0.28), 0px 1px 3px rgba(0, 0, 0, 0.35)",
    zIndex: 25,
    transition: "transform 150ms ease, background-color 150ms ease",
    "&:hover": { bgcolor: "#5b419b" },
    "&:active": { transform: "scale(0.98)" },
  };

  if (href) {
    return (
      <Box component={Link} href={href} sx={sx}>
        {icon}
        <span>{label}</span>
      </Box>
    );
  }

  return (
    <Box component="button" type="button" onClick={onClick} sx={sx}>
      {icon}
      <span>{label}</span>
    </Box>
  );
}

export function AttachmentThumbCard({
  name,
  onClick,
}: {
  name: string;
  onClick?: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      title={name}
      sx={{
        position: "relative",
        width: 100,
        height: 100,
        p: 0,
        border: 0,
        borderRadius: "12px",
        bgcolor: "transparent",
        cursor: "pointer",
        flexShrink: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        transition: "transform 120ms ease, filter 120ms ease",
        "&:hover": { filter: "brightness(1.08)", transform: "translateY(-1px)" },
      }}
    >
      <Box
        component="img"
        src="/figma/attachment-card.svg"
        alt=""
        sx={{ width: 100, height: 100, display: "block" }}
      />
      <Typography
        sx={{
          position: "absolute",
          bottom: 6,
          left: 6,
          right: 6,
          fontSize: 10,
          fontWeight: 600,
          color: tokens.onTertiaryContainer,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          textAlign: "center",
        }}
      >
        {name}
      </Typography>
    </Box>
  );
}

export function FileListRow({
  name,
  mime,
  onDownload,
  onRemove,
}: {
  name: string;
  mime?: string;
  onDownload?: () => void;
  onRemove?: () => void;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: "15px",
        width: "100%",
      }}
    >
      <Box
        onClick={onDownload}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "15px",
          flex: 1,
          minWidth: 0,
          cursor: onDownload ? "pointer" : "default",
          borderRadius: 1.5,
          "&:hover .file-row-title": onDownload ? { color: tokens.inversePrimary } : undefined,
        }}
      >
        <Box
          component="img"
          src="/figma/file-icon.svg"
          alt=""
          sx={{ width: 65, height: 64, flexShrink: 0, display: "block" }}
        />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            className="file-row-title"
            sx={{
              fontSize: 16,
              fontWeight: 600,
              color: "#ffffff",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              transition: "color 150ms ease",
            }}
          >
            {name}
          </Typography>
          <Typography sx={{ fontSize: 14, fontWeight: 600, color: tokens.subduedText }}>
            {formatFileKind(name, mime)}
          </Typography>
        </Box>
      </Box>

      {onRemove && (
        <Box
          component="button"
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          sx={{
            position: "relative",
            width: 30,
            height: 29,
            p: 0,
            border: 0,
            bgcolor: "transparent",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            "&:hover": { opacity: 0.85 },
          }}
        >
          <Box component="img" src="/figma/remove-circle.svg" alt="" sx={{ width: 30, height: 29 }} />
          <Box
            component="img"
            src="/figma/icon-close-x.svg"
            alt=""
            sx={{ position: "absolute", width: 11, height: 11 }}
          />
        </Box>
      )}
    </Box>
  );
}
