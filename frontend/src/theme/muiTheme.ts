import { createTheme } from "@mui/material/styles";
import type { ThemeMode } from "../types/routing";
import { readCssToken } from "./riskPalette";

export function buildMuiTheme(mode: ThemeMode) {
  const isDark = mode === "dark";
  const accent = readCssToken("--accent-primary", isDark ? "#38bdf8" : "#1a73e8");
  const textPrimary = readCssToken("--text-primary", isDark ? "#f8fafc" : "#111827");
  const textSecondary = readCssToken("--text-secondary", isDark ? "#cbd5e1" : "#5f6368");
  const bgCanvas = readCssToken("--bg-canvas", isDark ? "#0f172a" : "#e5e7eb");
  const bgPaper = readCssToken("--surface-elevated", isDark ? "#1e293b" : "#ffffff");
  const border = readCssToken(
    "--border-hairline",
    isDark ? "rgba(148,163,184,0.14)" : "rgba(15,23,42,0.08)"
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
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: "var(--font-sans)",
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: "none", borderColor: border },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, fontSize: "0.74rem" },
        },
      },
    },
  });
}
