import { useState } from "react";
import { Box, Divider, Popover, Stack, Typography } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import type { HeatmapMetric } from "../types/routing";

interface RiskLegendProps {
  metric: HeatmapMetric;
}

const SCALE_CONFIG: Record<
  HeatmapMetric,
  { unit: string; gradient: string; ticks: string[] }
> = {
  combined: {
    unit: "Risk",
    gradient:
      "linear-gradient(90deg, #3898e2 0%, #52c77d 25%, #f5b942 52%, #f07324 74%, #e53935 89%, #b91c1c 100%)",
    ticks: ["Low", "Mod", "High", "Sev", "Stop"],
  },
  wind: {
    unit: "mph",
    gradient:
      "linear-gradient(90deg, #3b4cc0 0%, #2bb3c0 24%, #52c77d 45%, #f5c542 64%, #f07d26 82%, #d93025 100%)",
    ticks: ["0", "15", "25", "35", "45", "55+"],
  },
  rain: {
    unit: "in/h",
    gradient:
      "linear-gradient(90deg, #38bdf8 0%, #0ea5e9 30%, #f59e0b 65%, #ea4335 85%, #b91c1c 100%)",
    ticks: ["0", "0.1", "0.25", "0.5", "1.0+"],
  },
  snow: {
    unit: "in/h",
    gradient:
      "linear-gradient(90deg, #7dd3fc 0%, #6366f1 35%, #a855f7 68%, #e11d48 88%, #9f1239 100%)",
    ticks: ["0", "0.5", "1.0", "2.0", "3.0+"],
  },
};

const THRESHOLD_ROWS = [
  { tier: "Low", color: "var(--risk-low)", wind: "< 25", rain: "< 0.10", snow: "< 0.5" },
  { tier: "Mod", color: "var(--risk-moderate)", wind: "25–34", rain: "0.10–0.24", snow: "0.5–0.99" },
  { tier: "High", color: "var(--risk-high)", wind: "35–44", rain: "0.25–0.49", snow: "1.0–1.99" },
  { tier: "Severe", color: "var(--risk-severe)", wind: "45–54", rain: "0.50–1.00", snow: "2.0–3.0" },
  { tier: "Stop", color: "var(--risk-no-travel)", wind: "≥ 55", rain: "> 1.00", snow: "> 3.0" },
];

export function RiskLegend({ metric }: RiskLegendProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const cfg = SCALE_CONFIG[metric];

  return (
    <>
      <Box
        component="button"
        type="button"
        className="floating-pill"
        onClick={(e) => setAnchorEl(anchorEl ? null : e.currentTarget)}
        aria-label="Open weather risk thresholds legend"
        sx={{
          px: { xs: 1.15, md: 1.5 },
          py: { xs: 0.45, md: 0.55 },
          minWidth: { xs: 192, md: 224 },
          cursor: "pointer",
          textAlign: "left",
          fontFamily: "var(--font-sans)",
          color: "var(--text-primary)",
          "&:hover": { bgcolor: "var(--surface-card)" },
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography
            variant="caption"
            className="tabular-nums"
            sx={{ fontWeight: 700, color: "var(--text-secondary)", fontSize: "0.66rem" }}
          >
            {cfg.unit}
          </Typography>

          <Box sx={{ flex: 1 }}>
            <Box sx={{ height: 6, borderRadius: "var(--radius-pill)", background: cfg.gradient }} />
            <Stack direction="row" justifyContent="space-between" mt={0.3}>
              {cfg.ticks.map((t) => (
                <Typography
                  key={t}
                  variant="caption"
                  className="tabular-nums"
                  sx={{ fontSize: "0.62rem", fontWeight: 600, color: "var(--text-secondary)", lineHeight: 1 }}
                >
                  {t}
                </Typography>
              ))}
            </Stack>
          </Box>

          <InfoOutlinedIcon sx={{ fontSize: 15, color: "var(--accent-primary)" }} />
        </Stack>
      </Box>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        transformOrigin={{ vertical: "bottom", horizontal: "right" }}
        slotProps={{
          paper: {
            sx: {
              p: 1.75,
              borderRadius: "16px",
              width: 318,
              bgcolor: "var(--surface-card)",
              boxShadow: "var(--shadow-panel)",
              border: "1px solid var(--border-hairline)",
            },
          },
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.82rem", mb: 1 }}>
          Weather Risk Thresholds
        </Typography>

        <Box
          className="tabular-nums"
          sx={{
            display: "grid",
            gridTemplateColumns: "1.15fr 0.9fr 1fr 0.95fr",
            gap: "5px 8px",
            alignItems: "center",
            fontSize: "0.7rem",
          }}
        >
          <Box sx={{ fontWeight: 700, color: "var(--text-muted)", fontSize: "0.65rem" }}>Risk</Box>
          <Box sx={{ fontWeight: 700, color: "var(--text-muted)", fontSize: "0.65rem" }}>Wind (mph)</Box>
          <Box sx={{ fontWeight: 700, color: "var(--text-muted)", fontSize: "0.65rem" }}>Rain (in/h)</Box>
          <Box sx={{ fontWeight: 700, color: "var(--text-muted)", fontSize: "0.65rem" }}>Snow (in/h)</Box>

          {THRESHOLD_ROWS.map((row) => (
            <Box key={row.tier} sx={{ display: "contents" }}>
              <Stack direction="row" alignItems="center" spacing={0.6}>
                <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: row.color, flexShrink: 0 }} />
                <Typography sx={{ fontSize: "0.7rem", fontWeight: 700 }}>{row.tier}</Typography>
              </Stack>
              <Box sx={{ color: "var(--text-secondary)", fontWeight: 500 }}>{row.wind}</Box>
              <Box sx={{ color: "var(--text-secondary)", fontWeight: 500 }}>{row.rain}</Box>
              <Box sx={{ color: "var(--text-secondary)", fontWeight: 500 }}>{row.snow}</Box>
            </Box>
          ))}
        </Box>

        <Divider sx={{ my: 1.15 }} />

        <Box sx={{ p: 0.9, borderRadius: "10px", bgcolor: "var(--risk-no-travel-bg)" }}>
          <Typography variant="caption" sx={{ display: "block", fontWeight: 700, color: "var(--risk-no-travel)", fontSize: "0.69rem", lineHeight: 1.35 }}>
            Load overrides: 45–54 mph + &gt;30k lb → No Travel · 35–44 mph + &gt;40k lb → Severe
          </Typography>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.85, fontSize: "0.67rem" }}>
          Click any checkpoint dot for ETA • Drag timeline for 0–48h forecast.
        </Typography>
      </Popover>
    </>
  );
}
