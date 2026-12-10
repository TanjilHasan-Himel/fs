import { Box, IconButton, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import type { HeatmapMetric } from "../types/routing";

interface ForecastSliderProps {
  baseTimeUtc: string;
  hoursCount: number;
  sliderHour: number;
  metric: HeatmapMetric;
  isPlaying: boolean;
  onSliderChange: (hour: number) => void;
  onMetricChange: (metric: HeatmapMetric) => void;
  onTogglePlay: () => void;
}

const METRICS: { value: HeatmapMetric; label: string }[] = [
  { value: "combined", label: "Risk" },
  { value: "wind", label: "Wind" },
  { value: "rain", label: "Rain" },
  { value: "snow", label: "Snow" },
];

function formatForecastTimestamp(baseIso: string, offsetHours: number): string {
  const dt = new Date(new Date(baseIso).getTime() + offsetHours * 3600 * 1000);
  const formatted = dt.toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  return `+${String(offsetHours).padStart(2, "0")}h • ${formatted}`;
}

export function ForecastSlider({
  baseTimeUtc,
  hoursCount,
  sliderHour,
  metric,
  isPlaying,
  onSliderChange,
  onMetricChange,
  onTogglePlay,
}: ForecastSliderProps) {
  const maxHour = Math.max(0, hoursCount - 1);

  return (
    <Box
      className="floating-pill"
      sx={{
        position: "fixed",
        bottom: { xs: "calc(45vh + 12px)", md: "20px" },
        left: { xs: "50%", md: "calc(50% + 188px)" },
        transform: "translateX(-50%)",
        width: { xs: "calc(100vw - 16px)", md: "min(620px, calc(100vw - 470px))" },
        borderRadius: { xs: "20px", md: "var(--radius-pill)" },
        zIndex: "var(--z-panel)",
        px: 2,
        py: 1,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <IconButton
          size="small"
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause forecast playback" : "Play forecast playback"}
          sx={{
            bgcolor: "var(--accent-primary)",
            color: "var(--accent-primary-contrast)",
            width: 32,
            height: 32,
            flexShrink: 0,
            "&:hover": { bgcolor: "var(--accent-primary-hover)" },
          }}
        >
          {isPlaying ? <PauseRoundedIcon fontSize="small" /> : <PlayArrowRoundedIcon fontSize="small" />}
        </IconButton>

        <Box sx={{ flex: 1, minWidth: 120 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="caption" className="tabular-nums" sx={{ fontWeight: 700, fontSize: "0.72rem" }}>
              {formatForecastTimestamp(baseTimeUtc, sliderHour)}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.66rem", display: { xs: "none", sm: "inline" } }}>
              0–48h Forecast
            </Typography>
          </Stack>
          <Slider
            size="small"
            min={0}
            max={maxHour}
            step={1}
            value={sliderHour}
            onChange={(_, val) => onSliderChange(Array.isArray(val) ? val[0] : val)}
            aria-label="0 to 48 hour forecast slider"
            sx={{ py: 0.25, color: "var(--accent-primary)", display: "block" }}
          />
        </Box>

        <ToggleButtonGroup
          size="small"
          exclusive
          value={metric}
          onChange={(_, val) => val && onMetricChange(val)}
          sx={{
            bgcolor: "var(--surface-pill)",
            borderRadius: "var(--radius-pill)",
            p: 0.25,
            "& .MuiToggleButton-root": {
              border: 0,
              borderRadius: "var(--radius-pill) !important",
              px: 1.1,
              py: 0.25,
              fontSize: "0.7rem",
            },
          }}
        >
          {METRICS.map((m) => (
            <ToggleButton key={m.value} value={m.value}>
              {m.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
    </Box>
  );
}
