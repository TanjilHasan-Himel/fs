import { Box, IconButton, Slider, Stack, Typography } from "@mui/material";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import type { HeatmapMetric } from "../types/routing";
import { SegmentedPills } from "./SegmentedPills";

interface ForecastSliderProps {
  baseTimeUtc: string;
  hoursCount: number;
  sliderHour: number;
  metric: HeatmapMetric;
  isPlaying: boolean;
  truckMileLabel?: string;
  onSliderChange: (hour: number) => void;
  onMetricChange: (metric: HeatmapMetric) => void;
  onTogglePlay: () => void;
}

const METRICS = [
  { value: "combined" as HeatmapMetric, label: "Risk" },
  { value: "wind" as HeatmapMetric, label: "Wind" },
  { value: "rain" as HeatmapMetric, label: "Rain" },
  { value: "snow" as HeatmapMetric, label: "Snow" },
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
  truckMileLabel,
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
        width: { xs: "calc(100vw - 16px)", md: "min(650px, calc(100vw - 470px))" },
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
            width: 34,
            height: 34,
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
            {truckMileLabel && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{ fontSize: "0.68rem", fontWeight: 600, color: "var(--accent-primary)", display: { xs: "none", sm: "inline" } }}
              >
                {truckMileLabel}
              </Typography>
            )}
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

        <SegmentedPills value={metric} options={METRICS} onChange={onMetricChange} />
      </Stack>
    </Box>
  );
}
