import type { RiskLevel, ThemeMode } from "../types/routing";

export const RISK_LEVELS: readonly RiskLevel[] = [
  "Low",
  "Moderate",
  "High",
  "Severe",
  "No Travel",
];

export const RISK_SCORE: Record<RiskLevel, number> = {
  Low: 1,
  Moderate: 2,
  High: 3,
  Severe: 4,
  "No Travel": 5,
};

const CSS_VAR_MAP: Record<RiskLevel, { color: string; bg: string; short: string }> = {
  Low: { color: "--risk-low", bg: "--risk-low-bg", short: "LOW" },
  Moderate: { color: "--risk-moderate", bg: "--risk-moderate-bg", short: "MOD" },
  High: { color: "--risk-high", bg: "--risk-high-bg", short: "HIGH" },
  Severe: { color: "--risk-severe", bg: "--risk-severe-bg", short: "SEV" },
  "No Travel": { color: "--risk-no-travel", bg: "--risk-no-travel-bg", short: "STOP" },
};

export function readCssToken(name: string, fallback = ""): string {
  if (typeof window === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}

export function getRiskPalette(_theme: ThemeMode): Record<
  RiskLevel,
  { color: string; bg: string; short: string }
> {
  return {
    Low: {
      color: readCssToken(CSS_VAR_MAP.Low.color, "#10b981"),
      bg: readCssToken(CSS_VAR_MAP.Low.bg, "rgba(16,185,129,0.14)"),
      short: "LOW",
    },
    Moderate: {
      color: readCssToken(CSS_VAR_MAP.Moderate.color, "#f59e0b"),
      bg: readCssToken(CSS_VAR_MAP.Moderate.bg, "rgba(245,158,11,0.14)"),
      short: "MOD",
    },
    High: {
      color: readCssToken(CSS_VAR_MAP.High.color, "#f97316"),
      bg: readCssToken(CSS_VAR_MAP.High.bg, "rgba(249,115,22,0.15)"),
      short: "HIGH",
    },
    Severe: {
      color: readCssToken(CSS_VAR_MAP.Severe.color, "#ef4444"),
      bg: readCssToken(CSS_VAR_MAP.Severe.bg, "rgba(239,68,68,0.16)"),
      short: "SEV",
    },
    "No Travel": {
      color: readCssToken(CSS_VAR_MAP["No Travel"].color, "#e11d48"),
      bg: readCssToken(CSS_VAR_MAP["No Travel"].bg, "rgba(225,29,72,0.2)"),
      short: "STOP",
    },
  };
}
