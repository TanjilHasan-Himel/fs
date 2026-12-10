import { Box, IconButton, Slider, Stack, Typography } from "@mui/material";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import type { HeatmapGrid, HeatmapMetric } from "../types/routing";

interface ForecastSliderProps {
  grid: HeatmapGrid;
  sliderHour: number;
  metric: HeatmapMetric;
  isPlaying: boolean;
  railCollapsed?: boolean;
  truckMileLabel?: string;
  onSliderChange: (hour: number) => void;
  onTogglePlay: () => void;
}

function formatForecastTimestamp(baseIso: string, offsetHours: number): string {
  const dt = new Date(new Date(baseIso).getTime() + offsetHours * 3600 * 1000);
  const formatted = dt.toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  return `+${String(offsetHours).padStart(2, "0")}h • ${formatted}`;
}

function getDayMarkers(baseIso: string, maxHour: number): { hour: number; label: string }[] {
  const baseMs = new Date(baseIso).getTime();
  return [0, 24, maxHour].map((h) => ({
    hour: h,
    label: new Date(baseMs + h * 3600 * 1000).toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
  }));
}

function summarizeHourField(grid: HeatmapGrid, hourOffset: number, metric: HeatmapMetric): string {
  const h = Math.max(0, Math.min(grid.hours_count - 1, Math.round(hourOffset)));
  let maxWind = 0, maxRain = 0, maxSnow = 0;
  for (const pt of grid.points) {
    maxWind = Math.max(maxWind, pt.wind[h] ?? 0);
    maxRain = Math.max(maxRain, pt.rain[h] ?? 0);
    maxSnow = Math.max(maxSnow, pt.snow[h] ?? 0);
  }
  if (metric === "rain") return maxRain > 0 ? `Max ${maxRain.toFixed(2)} in/h` : "No rain (0.0 in/h)";
  if (metric === "snow") return maxSnow > 0 ? `Max ${maxSnow.toFixed(2)} in/h` : "No snow (0.0 in/h)";
  return `Corridor max ${Math.round(maxWind)} mph`;
}

export function ForecastSlider({
  grid,
  sliderHour,
  metric,
  isPlaying,
  railCollapsed = false,
  truckMileLabel,
  onSliderChange,
  onTogglePlay,
}: ForecastSliderProps) {
  const maxHour = Math.max(0, grid.hours_count - 1);
  const dayMarkers = getDayMarkers(grid.base_time_utc, maxHour);
  const statusSummary = summarizeHourField(grid, sliderHour, metric);
  const mobileBottom = railCollapsed ? "62px" : "calc(46dvh + 8px)";

  return (
    <Box
      className="floating-pill"
      sx={{
        position: "fixed",
        bottom: { xs: mobileBottom, md: "20px" },
        left: { xs: "8px", md: "calc(50% + 76px)" },
        right: { xs: "8px", md: "auto" },
        transform: { xs: "none", md: "translateX(-50%)" },
        width: { xs: "auto", md: "min(560px, calc(100vw - 660px))" },
        borderRadius: { xs: "18px", md: "var(--radius-pill)" },
        zIndex: "var(--z-panel)",
        px: { xs: 1.5, md: 2 },
        py: { xs: 0.75, md: 1 },
        transition: "bottom 180ms ease",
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
            width: 36,
            height: 36,
            flexShrink: 0,
            "&:hover": { bgcolor: "var(--accent-primary-hover)" },
          }}
        >
          {isPlaying ? <PauseRoundedIcon fontSize="small" /> : <PlayArrowRoundedIcon fontSize="small" />}
        </IconButton>

        <Box sx={{ flex: 1, minWidth: 140 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{
                fontWeight: 700,
                fontSize: "0.72rem",
                px: 1,
                py: 0.2,
                borderRadius: "var(--radius-pill)",
                bgcolor: "var(--accent-soft)",
                color: "var(--accent-primary)",
                whiteSpace: "nowrap",
              }}
            >
              {formatForecastTimestamp(grid.base_time_utc, sliderHour)}
            </Typography>
            <Typography
              variant="caption"
              className="tabular-nums"
              noWrap
              sx={{ fontSize: "0.66rem", fontWeight: 600, color: "var(--text-secondary)" }}
            >
              {truckMileLabel ? `${truckMileLabel} • ` : ""}{statusSummary}
            </Typography>
          </Stack>

          <Box sx={{ px: 0.5, pt: 0.25 }}>
            <Slider
              size="small"
              min={0}
              max={maxHour}
              step={1}
              value={sliderHour}
              onChange={(_, val) => onSliderChange(Array.isArray(val) ? val[0] : val)}
              aria-label="0 to 48 hour forecast slider"
              sx={{ py: 0.5, color: "var(--accent-primary)", display: "block" }}
            />
          </Box>

          <Stack direction="row" justifyContent="space-between" sx={{ px: 0.5 }}>
            {dayMarkers.map((d) => (
              <Typography
                key={d.hour}
                variant="caption"
                sx={{ fontSize: "0.64rem", color: "var(--text-muted)", fontWeight: 600, lineHeight: 1 }}
              >
                {d.label}
              </Typography>
            ))}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
