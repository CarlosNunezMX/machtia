"use client";
import { createTheme } from "@mui/material/styles";

export const tokens = {
  surface: "#141218",
  surfaceContainer: "#211F26",
  surfaceBright: "#3B383E",
  surfaceVariant: "#49454F",
  primary: "#6750A4",
  primaryContainer: "#4F378B",
  onPrimaryContainer: "#EADDFF",
  inversePrimary: "#D0BCFF",
  secondaryContainer: "#4A4458",
  onSecondaryContainer: "#E8DEF8",
  tertiaryContainer: "#633B48",
  onTertiaryContainer: "#FFD8E4",
  error: "#B3261E",
  onSurface: "#FFFFFF",
  onSurfaceSoft: "#E6E0E9",
  onSurfaceVariant: "#CAC4D0",
  mutedText: "#BDBDBD",
  subduedText: "#B8B8B8",
  outline: "#938F99",
} as const;

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: tokens.primaryContainer,
      light: tokens.inversePrimary,
      contrastText: tokens.onPrimaryContainer,
    },
    secondary: {
      main: tokens.secondaryContainer,
      contrastText: tokens.onSecondaryContainer,
    },
    error: {
      main: tokens.error,
      contrastText: "#FFFFFF",
    },
    background: {
      default: tokens.surface,
      paper: tokens.surfaceContainer,
    },
    text: {
      primary: tokens.onSurface,
      secondary: tokens.onSurfaceVariant,
    },
    divider: "rgba(255, 255, 255, 0.12)",
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif",
    h4: { fontWeight: 900, letterSpacing: "-0.02em" },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: tokens.surface,
          color: tokens.onSurface,
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
          borderRadius: 8,
          boxShadow: "none",
          "&:hover": { boxShadow: "none" },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.surfaceContainer,
          backgroundImage: "none",
          boxShadow: "none",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
  },
});
