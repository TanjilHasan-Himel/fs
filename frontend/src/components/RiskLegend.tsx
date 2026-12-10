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
              borderRadius: "14px",
              width: 280,
              bgcolor: "var(--surface-card)",
              boxShadow: "var(--shadow-panel)",
              border: "1px solid var(--border-hairline)",
            },
          },
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.8rem" }}>
          Truck Weather & Load Rules
        </Typography>
        <Stack spacing={0.45} mt={0.85} className="tabular-nums">
          <Typography variant="caption" color="text.secondary">
            <strong>Wind:</strong> &lt;25 Low • 25–34 Mod • 35–44 High • 45–54 Sev • ≥55 Stop
          </Typography>
          <Typography variant="caption" color="text.secondary">
            <strong>Rain:</strong> &lt;0.1 Low • 0.1–0.25 Mod • 0.25–0.5 High • 0.5–1 Sev • &gt;1 Stop
          </Typography>
          <Typography variant="caption" color="text.secondary">
            <strong>Snow:</strong> &lt;0.5 Low • 0.5–1 Mod • 1–2 High • 2–3 Sev • &gt;3 Stop
          </Typography>
        </Stack>
        <Divider sx={{ my: 1 }} />
        <Typography variant="caption" sx={{ display: "block", fontWeight: 600, color: "var(--risk-no-travel)" }}>
          Load overrides: 45–54 mph + &gt;30k lb → No Travel | 35–44 mph + &gt;40k lb → Severe
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75, fontSize: "0.68rem" }}>
          Tap any route dot for checkpoint ETA • Drag timeline for 0–48h forecast & live truck mile.
        </Typography>
      </Popover>
    </>
  );
}
