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
  const cfg = SCALE_CONFIG[metric];

  return (
    <Box
      className="floating-pill"
      sx={{
        px: { xs: 1.15, md: 1.5 },
        py: { xs: 0.4, md: 0.55 },
        minWidth: { xs: 192, md: 224 },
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

        <Tooltip
          title="Load rules: 45–54 mph + >30k lb → No Travel | 35–44 mph + >40k lb → Severe"
          placement="top-end"
        >
          <InfoOutlinedIcon sx={{ fontSize: 14, color: "var(--text-muted)", cursor: "help" }} />
        </Tooltip>
      </Stack>
    </Box>
  );
}
