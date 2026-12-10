import { Box, IconButton, Stack, Tooltip } from "@mui/material";
import AcUnitRoundedIcon from "@mui/icons-material/AcUnitRounded";
import AirRoundedIcon from "@mui/icons-material/AirRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import WaterDropRoundedIcon from "@mui/icons-material/WaterDropRounded";
import type { HeatmapMetric } from "../types/routing";

interface WeatherLayerRailProps {
  metric: HeatmapMetric;
  onMetricChange: (metric: HeatmapMetric) => void;
}

const LAYERS: { value: HeatmapMetric; label: string; icon: JSX.Element }[] = [
  { value: "combined", label: "Combined Risk", icon: <ShieldRoundedIcon sx={{ fontSize: 18 }} /> },
  { value: "wind", label: "Wind Streamlines", icon: <AirRoundedIcon sx={{ fontSize: 18 }} /> },
  { value: "rain", label: "Rain Radar", icon: <WaterDropRoundedIcon sx={{ fontSize: 18 }} /> },
  { value: "snow", label: "Snowfall", icon: <AcUnitRoundedIcon sx={{ fontSize: 18 }} /> },
];

export function WeatherLayerRail({ metric, onMetricChange }: WeatherLayerRailProps) {
  return (
    <Stack
      spacing={1}
      sx={{
        position: "fixed",
        top: { xs: "12px", md: "var(--space-4)" },
        right: { xs: "12px", md: "var(--space-4)" },
        zIndex: "var(--z-panel)",
      }}
    >
      {LAYERS.map((layer) => {
        const active = layer.value === metric;
        return (
          <Tooltip key={layer.value} title={layer.label} placement="left">
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 0.75 }}>
              <Box
                sx={{
                  px: 1,
                  py: 0.25,
                  borderRadius: "var(--radius-pill)",
                  bgcolor: "var(--surface-glass)",
                  color: active ? "var(--accent-primary)" : "var(--text-secondary)",
                  fontSize: "0.7rem",
                  fontWeight: active ? 700 : 600,
                  boxShadow: "var(--shadow-card)",
                  display: { xs: "none", md: "block" },
                  pointerEvents: "none",
                }}
              >
                {layer.label.split(" ")[0]}
              </Box>
              <IconButton
                size="small"
                onClick={() => onMetricChange(layer.value)}
                aria-label={layer.label}
                sx={{
                  width: 38,
                  height: 38,
                  bgcolor: active ? "var(--accent-primary)" : "var(--surface-card)",
                  color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                  border: "1px solid var(--border-hairline)",
                  boxShadow: "var(--shadow-card)",
                  "&:hover": {
                    bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill)",
                  },
                }}
              >
                {layer.icon}
              </IconButton>
            </Box>
          </Tooltip>
        );
      })}
    </Stack>
  );
}
