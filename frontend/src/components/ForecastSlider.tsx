import { Box, IconButton, Slider, Stack, Typography } from "@mui/material";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";

interface ForecastSliderProps {
  baseTimeUtc: string;
  hoursCount: number;
  sliderHour: number;
  isPlaying: boolean;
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
      day: "numeric",
    }),
  }));
}

export function ForecastSlider({
  baseTimeUtc,
  hoursCount,
  sliderHour,
  isPlaying,
  truckMileLabel,
  onSliderChange,
  onTogglePlay,
}: ForecastSliderProps) {
  const maxHour = Math.max(0, hoursCount - 1);
  const dayMarkers = getDayMarkers(baseTimeUtc, maxHour);

  return (
    <Box
      className="floating-pill"
      sx={{
        position: "fixed",
        bottom: { xs: "calc(45vh + 12px)", md: "20px" },
        left: { xs: "50%", md: "calc(50% + 75px)" },
        transform: "translateX(-50%)",
        width: { xs: "calc(100vw - 16px)", md: "min(520px, calc(100vw - 690px))" },
        borderRadius: { xs: "20px", md: "var(--radius-pill)" },
        zIndex: "var(--z-panel)",
        px: 1.75,
        py: 0.9,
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

        <Box sx={{ flex: 1, minWidth: 140 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{
                fontWeight: 700,
                fontSize: "0.72rem",
                px: 0.9,
                py: 0.15,
                borderRadius: "var(--radius-pill)",
                bgcolor: "var(--accent-soft)",
                color: "var(--accent-primary)",
              }}
            >
              {formatForecastTimestamp(baseTimeUtc, sliderHour)}
            </Typography>
            {truckMileLabel && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{ fontSize: "0.68rem", fontWeight: 600, color: "var(--text-secondary)", display: { xs: "none", sm: "inline" } }}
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
            sx={{ py: 0.35, color: "var(--accent-primary)", display: "block" }}
          />

          <Stack direction="row" justifyContent="space-between" sx={{ mt: -0.35 }}>
            {dayMarkers.map((d) => (
              <Typography
                key={d.hour}
                variant="caption"
                sx={{ fontSize: "0.62rem", color: "var(--text-muted)", fontWeight: 600, lineHeight: 1 }}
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
