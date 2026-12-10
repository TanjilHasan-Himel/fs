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
    <Box
      className="floating-card"
      sx={{
        position: "fixed",
        top: { xs: "12px", md: "var(--space-4)" },
        right: { xs: "10px", md: "var(--space-4)" },
        zIndex: "var(--z-panel)",
        p: 0.5,
        borderRadius: "14px",
        width: { xs: 80, md: 88 },
      }}
    >
      <Stack spacing={0.35}>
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
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-start",
                  gap: 0.75,
                  px: 1.05,
                  py: { xs: 0.6, md: 0.7 },
                  borderRadius: "10px",
                  border: 0,
                  bgcolor: active ? "var(--accent-primary)" : "transparent",
                  color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                  cursor: "pointer",
                  fontFamily: "var(--font-sans)",
                  transition: "background-color 120ms ease",
                  "&:hover": {
                    bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill)",
                  },
                }}
              >
                {layer.icon}
                <Typography sx={{ fontSize: { xs: "0.69rem", md: "0.73rem" }, fontWeight: 700, lineHeight: 1 }}>
                  {layer.short}
                </Typography>
              </Box>
            </Tooltip>
          );
        })}
      </Stack>
    </Box>
  );
}
