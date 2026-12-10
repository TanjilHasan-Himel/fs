import { Box, Stack, Typography } from "@mui/material";
import WarningRoundedIcon from "@mui/icons-material/WarningRounded";
import { RISK_LEVELS, getRiskPalette } from "../theme/riskPalette";
import type { RouteOption, ThemeMode } from "../types/routing";
import { formatDuration } from "../utils/recalculateRisk";

interface RouteCardProps {
  route: RouteOption;
  selected: boolean;
  themeMode: ThemeMode;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
}

export function RouteCard({
  route,
  selected,
  themeMode,
  onSelect,
  onHover,
}: RouteCardProps) {
  const palette = getRiskPalette(themeMode);
  const { summary } = route;
  const totalMiles = route.distance_miles || 1;
  const statusColor =
    summary.max_risk_level === "Low"
      ? "var(--risk-low)"
      : palette[summary.max_risk_level].color;

  const lastCp = route.checkpoints[route.checkpoints.length - 1];
  const etaStr = lastCp
    ? new Date(lastCp.eta_utc).toLocaleString(undefined, {
        weekday: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
  const peakWind = route.checkpoints.reduce((m, c) => Math.max(m, c.wind_mph), 0);

  return (
    <Box
      onClick={onSelect}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      sx={{
        px: 2.5,
        py: 1.65,
        cursor: "pointer",
        backgroundColor: selected ? "var(--surface-selected)" : "transparent",
        borderLeft: selected ? "4px solid var(--accent-primary)" : "4px solid transparent",
        borderBottom: "1px solid var(--border-hairline)",
        transition: "background-color 140ms ease",
        "&:hover": { backgroundColor: selected ? "var(--surface-selected)" : "var(--surface-hover)" },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={1}>
        <Stack direction="row" alignItems="baseline" spacing={0.75} minWidth={0}>
          <Typography variant="subtitle2" className="tabular-nums" sx={{ fontWeight: 700, fontSize: "0.95rem" }}>
            {formatDuration(route.duration_seconds)}
          </Typography>
          <Typography variant="caption" className="tabular-nums" sx={{ color: "var(--text-secondary)", fontWeight: 600 }}>
            {route.distance_miles.toFixed(0)} mi
          </Typography>
          {etaStr && (
            <Typography variant="caption" noWrap className="tabular-nums" sx={{ color: "var(--text-muted)", fontSize: "0.7rem" }}>
              · ETA {etaStr}
            </Typography>
          )}
        </Stack>

        <Stack direction="row" alignItems="center" spacing={0.5} flexShrink={0}>
          <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: statusColor }} />
          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.7rem", color: statusColor }}>
            {route.is_recommended && !summary.has_no_travel ? "Best" : summary.max_risk_level}
          </Typography>
        </Stack>
      </Stack>

      <Typography
        variant="caption"
        className="tabular-nums"
        sx={{ display: "block", mt: 0.25, color: "var(--text-secondary)", fontSize: "0.71rem" }}
      >
        {route.name} · Peak {Math.round(peakWind)} mph · {summary.severe_miles} Severe mi · Avg {summary.weighted_avg_risk.toFixed(2)}
      </Typography>

      {summary.has_no_travel && (
        <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mt: 0.6 }}>
          <WarningRoundedIcon sx={{ fontSize: 14, color: "var(--risk-no-travel)" }} />
          <Typography variant="caption" sx={{ color: "var(--risk-no-travel)", fontSize: "0.7rem", fontWeight: 600 }}>
            {summary.no_travel_reasons[0] || "No Travel threshold exceeded"}
          </Typography>
        </Stack>
      )}

      <Box
        sx={{
          display: "flex",
          height: 3,
          borderRadius: "var(--radius-pill)",
          overflow: "hidden",
          mt: 0.9,
          bgcolor: "var(--surface-pill)",
        }}
      >
        {RISK_LEVELS.map((lvl) => {
          const pct = (summary.miles_by_risk[lvl] / totalMiles) * 100;
          if (pct <= 0) return null;
          return (
            <Box
              key={lvl}
              sx={{ width: `${pct}%`, bgcolor: lvl === "Low" ? "var(--route-low)" : palette[lvl].color }}
              title={`${lvl}: ${summary.miles_by_risk[lvl]} mi`}
            />
          );
        })}
      </Box>
    </Box>
  );
}
