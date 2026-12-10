import { Box, Divider, IconButton, Stack, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AirRoundedIcon from "@mui/icons-material/AirRounded";
import WaterDropRoundedIcon from "@mui/icons-material/WaterDropRounded";
import AcUnitRoundedIcon from "@mui/icons-material/AcUnitRounded";
import type { Checkpoint, ThemeMode } from "../types/routing";
import { RiskBadge } from "./RiskBadge";

interface CheckpointInspectorProps {
  checkpoint: Checkpoint;
  themeMode: ThemeMode;
  onClose: () => void;
}

export function CheckpointInspector({
  checkpoint,
  themeMode,
  onClose,
}: CheckpointInspectorProps) {
  const etaFormatted = new Date(checkpoint.eta_utc).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <Box
      className="glass-panel"
      sx={{
        position: "fixed",
        right: "var(--space-4)",
        top: { xs: 68, md: "auto" },
        bottom: { xs: "auto", md: 96 },
        width: 300,
        zIndex: "var(--z-overlay)",
        p: 2,
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {checkpoint.routeName || "Selected Route"}
          </Typography>
          <Typography variant="subtitle2" className="tabular-nums" sx={{ fontWeight: 700 }}>
            Mile {checkpoint.mile_marker.toFixed(1)}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} aria-label="Close checkpoint inspector">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>

      <Stack direction="row" alignItems="center" justifyContent="space-between" mt={1}>
        <RiskBadge level={checkpoint.risk_level} themeMode={themeMode} />
        <Typography variant="caption" className="tabular-nums" color="text.secondary">
          ETA: {etaFormatted}
        </Typography>
      </Stack>

      <Divider sx={{ my: 1.25 }} />

      <Stack direction="row" justifyContent="space-between" className="tabular-nums">
        <Stack alignItems="center" spacing={0.25}>
          <AirRoundedIcon sx={{ fontSize: 16, color: "var(--text-secondary)" }} />
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            {checkpoint.wind_mph.toFixed(1)} mph
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.65rem" }}>
            {checkpoint.wind_risk}
          </Typography>
        </Stack>
        <Stack alignItems="center" spacing={0.25}>
          <WaterDropRoundedIcon sx={{ fontSize: 16, color: "var(--text-secondary)" }} />
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            {checkpoint.rain_in_hr.toFixed(2)} in/h
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.65rem" }}>
            {checkpoint.rain_risk}
          </Typography>
        </Stack>
        <Stack alignItems="center" spacing={0.25}>
          <AcUnitRoundedIcon sx={{ fontSize: 16, color: "var(--text-secondary)" }} />
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            {checkpoint.snow_in_hr.toFixed(2)} in/h
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.65rem" }}>
            {checkpoint.snow_risk}
          </Typography>
        </Stack>
      </Stack>

      <Box
        sx={{
          mt: 1.25,
          p: 1,
          borderRadius: "var(--radius-sm)",
          bgcolor: checkpoint.load_override ? "var(--risk-severe-bg)" : "var(--surface-subtle)",
          border: checkpoint.load_override
            ? "1px solid var(--risk-severe)"
            : "1px solid var(--border-hairline)",
        }}
      >
        <Typography variant="caption" sx={{ display: "block", fontSize: "0.72rem" }}>
          {checkpoint.load_override ? "Load Rule Escalation: " : "Condition: "}
          {checkpoint.reason}
        </Typography>
      </Box>
    </Box>
  );
}
