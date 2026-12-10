import { createTheme } from "@mui/material/styles";
import type { ThemeMode } from "../types/routing";
import { readCssToken } from "./riskPalette";

export function buildMuiTheme(mode: ThemeMode) {
  const isDark = mode === "dark";
  const accent = readCssToken("--accent-primary", isDark ? "#38bdf8" : "#0284c7");
  const textPrimary = readCssToken("--text-primary", isDark ? "#f8fafc" : "#0f172a");
  const textSecondary = readCssToken("--text-secondary", isDark ? "#94a3b8" : "#475569");
  const bgCanvas = readCssToken("--bg-canvas", isDark ? "#0b1120" : "#f1f5f9");
  const bgPaper = readCssToken("--surface-elevated", isDark ? "#1e293b" : "#f8fafc");
  const border = readCssToken(
    "--border-hairline",
    isDark ? "rgba(148,163,184,0.16)" : "rgba(15,23,42,0.12)"
  );

  return createTheme({
    palette: {
      mode,
      primary: { main: accent },
      background: { default: bgCanvas, paper: bgPaper },
      text: { primary: textPrimary, secondary: textSecondary },
      divider: border,
    },
    spacing: 8,
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "var(--font-sans)",
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderColor: border,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            fontSize: "0.875rem",
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: border,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, fontSize: "0.75rem" },
        },
      },
    },
  });
}
