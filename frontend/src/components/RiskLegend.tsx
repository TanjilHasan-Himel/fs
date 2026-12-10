import { Box, Stack, Tooltip, Typography } from "@mui/material";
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
      "linear-gradient(90deg, #38bdf8 0%, #10b981 24%, #f59e0b 52%, #f97316 74%, #ea4335 89%, #b91c1c 100%)",
    ticks: ["Low", "Mod", "High", "Sev", "Stop"],
  },
  wind: {
    unit: "mph",
    gradient:
      "linear-gradient(90deg, #38bdf8 0%, #10b981 35%, #f59e0b 55%, #f97316 72%, #ea4335 86%, #b91c1c 100%)",
    ticks: ["0", "25", "35", "45", "55+"],
  },
  rain: {
    unit: "in/h",
    gradient:
      "linear-gradient(90deg, #bae6fd 0%, #38bdf8 25%, #0284c7 50%, #f59e0b 75%, #ea4335 90%, #b91c1c 100%)",
    ticks: ["0", "0.1", "0.25", "0.5", "1.0+"],
  },
  snow: {
    unit: "in/h",
    gradient:
      "linear-gradient(90deg, #e0f2fe 0%, #7dd3fc 30%, #38bdf8 55%, #818cf8 78%, #c084fc 92%, #be123c 100%)",
    ticks: ["0", "0.5", "1.0", "2.0", "3.0+"],
  },
};

export function RiskLegend({ metric }: RiskLegendProps) {
  const cfg = SCALE_CONFIG[metric];

  return (
    <Box
      className="floating-pill"
      sx={{
        position: "fixed",
        top: "var(--space-4)",
        right: "var(--space-4)",
        zIndex: "var(--z-panel)",
        px: 1.75,
        py: 0.9,
        minWidth: 232,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.25}>
        <Typography
          variant="caption"
          className="tabular-nums"
          sx={{ fontWeight: 700, color: "var(--text-secondary)", fontSize: "0.68rem", minWidth: 28 }}
        >
          {cfg.unit}
        </Typography>

        <Box sx={{ flex: 1 }}>
          <Box
            sx={{
              height: 8,
              borderRadius: "var(--radius-pill)",
              background: cfg.gradient,
            }}
          />
          <Stack direction="row" justifyContent="space-between" mt={0.35}>
            {cfg.ticks.map((t) => (
              <Typography
                key={t}
                variant="caption"
                className="tabular-nums"
                sx={{ fontSize: "0.64rem", fontWeight: 600, color: "var(--text-secondary)", lineHeight: 1 }}
              >
                {t}
              </Typography>
            ))}
          </Stack>
        </Box>

        <Tooltip
          title="Load overrides: Wind 45–54 mph + >30,000 lb → No Travel | Wind 35–44 mph + >40,000 lb → Severe"
          placement="bottom-end"
        >
          <InfoOutlinedIcon sx={{ fontSize: 15, color: "var(--text-muted)", cursor: "help" }} />
        </Tooltip>
      </Stack>
    </Box>
  );
}
