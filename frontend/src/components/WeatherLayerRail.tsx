import { Box, Stack, Tooltip, Typography } from "@mui/material";
import AcUnitRoundedIcon from "@mui/icons-material/AcUnitRounded";
import AirRoundedIcon from "@mui/icons-material/AirRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import WaterDropRoundedIcon from "@mui/icons-material/WaterDropRounded";
import type { HeatmapMetric } from "../types/routing";

interface WeatherLayerRailProps {
  metric: HeatmapMetric;
  onMetricChange: (metric: HeatmapMetric) => void;
}

const LAYERS: { value: HeatmapMetric; short: string; label: string; icon: JSX.Element }[] = [
  { value: "combined", short: "Risk", label: "Combined weather risk layer", icon: <ShieldRoundedIcon sx={{ fontSize: 15 }} /> },
  { value: "wind", short: "Wind", label: "Wind speed & streamlines (mph)", icon: <AirRoundedIcon sx={{ fontSize: 15 }} /> },
  { value: "rain", short: "Rain", label: "Rain radar intensity (in/hr)", icon: <WaterDropRoundedIcon sx={{ fontSize: 15 }} /> },
  { value: "snow", short: "Snow", label: "Snowfall intensity (in/hr)", icon: <AcUnitRoundedIcon sx={{ fontSize: 15 }} /> },
];

export function WeatherLayerRail({ metric, onMetricChange }: WeatherLayerRailProps) {
  return (
    <Stack
      spacing={0.75}
      alignItems="flex-end"
      sx={{
        position: "fixed",
        top: { xs: "12px", md: "var(--space-4)" },
        right: { xs: "10px", md: "var(--space-4)" },
        zIndex: "var(--z-panel)",
      }}
    >
      {LAYERS.map((layer) => {
        const active = layer.value === metric;
        return (
          <Tooltip key={layer.value} title={layer.label} placement="left">
            <Box
              component="button"
              type="button"
              onClick={() => onMetricChange(layer.value)}
              aria-label={layer.label}
              aria-pressed={active}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.6,
                px: { xs: 1, md: 1.25 },
                py: { xs: 0.55, md: 0.7 },
                borderRadius: "var(--radius-pill)",
                bgcolor: active ? "var(--accent-primary)" : "var(--surface-card)",
                color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                border: "1px solid var(--border-hairline)",
                boxShadow: "var(--shadow-card)",
                cursor: "pointer",
                fontFamily: "var(--font-sans)",
                transition: "background-color 120ms ease, transform 120ms ease",
                "&:hover": {
                  bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill)",
                },
              }}
            >
              {layer.icon}
              <Typography sx={{ fontSize: { xs: "0.68rem", md: "0.72rem" }, fontWeight: 700, lineHeight: 1 }}>
                {layer.short}
              </Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Stack>
  );
}
