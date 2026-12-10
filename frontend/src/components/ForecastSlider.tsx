import { Box, IconButton, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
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
  { value: "combined", label: "Combined Risk" },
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
      className="glass-panel"
      sx={{
        position: "fixed",
        bottom: { xs: "calc(45vh + 16px)", md: "20px" },
        left: { xs: "50%", md: "calc(50% + 198px)" },
        transform: "translateX(-50%)",
        width: { xs: "calc(100vw - 16px)", md: "min(620px, calc(100vw - 440px))" },
        zIndex: "var(--z-panel)",
        px: 2,
        py: 1.25,
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} mb={0.5}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconButton
            size="small"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause forecast playback" : "Play forecast playback"}
            sx={{
              bgcolor: "var(--accent-soft)",
              color: "var(--accent-primary)",
              width: 28,
              height: 28,
            }}
          >
            {isPlaying ? <PauseRoundedIcon fontSize="small" /> : <PlayArrowRoundedIcon fontSize="small" />}
          </IconButton>
          <Typography
            variant="caption"
            className="tabular-nums"
            sx={{ fontWeight: 600, color: "var(--text-primary)" }}
          >
            {formatForecastTimestamp(baseTimeUtc, sliderHour)}
          </Typography>
        </Stack>

        <ToggleButtonGroup
          size="small"
          exclusive
          value={metric}
          onChange={(_, val) => val && onMetricChange(val)}
        >
          {METRICS.map((m) => (
            <ToggleButton
              key={m.value}
              value={m.value}
              sx={{ px: 1, py: 0.25, fontSize: "0.7rem" }}
            >
              {m.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      <Slider
        size="small"
        min={0}
        max={maxHour}
        step={1}
        value={sliderHour}
        onChange={(_, val) => onSliderChange(Array.isArray(val) ? val[0] : val)}
        aria-label="0 to 48 hour forecast slider"
        sx={{ py: 0.5, color: "var(--accent-primary)" }}
      />
    </Box>
  );
}
