import { Box, Chip, Stack, Typography } from "@mui/material";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import WarningRoundedIcon from "@mui/icons-material/WarningRounded";
import { RISK_LEVELS, getRiskPalette } from "../theme/riskPalette";
import type { RouteOption, ThemeMode } from "../types/routing";
import { formatDuration } from "../utils/recalculateRisk";
import { RiskBadge } from "./RiskBadge";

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
        p: 1.5,
        borderRadius: "var(--radius-md)",
        cursor: "pointer",
        backgroundColor: selected ? "var(--surface-hover)" : "var(--surface-subtle)",
        border: selected
          ? "1.5px solid var(--accent-primary)"
          : "1px solid var(--border-hairline)",
        transition: "border-color 150ms ease, background-color 150ms ease",
        "&:hover": { backgroundColor: "var(--surface-hover)" },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Stack direction="row" alignItems="center" spacing={0.75} minWidth={0}>
          <Typography
            variant="subtitle2"
            noWrap
            sx={{ fontWeight: 700, color: "var(--text-primary)" }}
          >
            #{route.rank} {route.name}
          </Typography>
          {route.is_recommended && (
            <Chip
              size="small"
              icon={<VerifiedRoundedIcon sx={{ fontSize: "14px !important" }} />}
              label={summary.has_no_travel ? "Least Hazardous" : "Recommended"}
              sx={{
                height: 20,
                fontSize: "0.68rem",
                bgcolor: summary.has_no_travel ? "var(--risk-high-bg)" : "var(--accent-soft)",
                color: summary.has_no_travel ? "var(--risk-high)" : "var(--accent-primary)",
              }}
            />
          )}
        </Stack>
        <RiskBadge level={summary.max_risk_level} themeMode={themeMode} compact />
      </Stack>

      <Typography
        variant="caption"
        className="tabular-nums"
        sx={{ display: "block", mt: 0.5, color: "var(--text-secondary)" }}
      >
        {route.recommendation_reason}
      </Typography>

      {summary.has_no_travel && (
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="flex-start"
          sx={{
            mt: 1,
            p: 0.75,
            borderRadius: "var(--radius-sm)",
            bgcolor: "var(--risk-no-travel-bg)",
            border: "1px solid var(--risk-no-travel)",
          }}
        >
          <WarningRoundedIcon sx={{ fontSize: 15, color: "var(--risk-no-travel)", mt: 0.1 }} />
          <Typography variant="caption" sx={{ color: "var(--text-primary)", fontSize: "0.7rem" }}>
            <strong>NO TRAVEL:</strong> {summary.no_travel_reasons[0] || "Hazardous weather threshold exceeded"}
          </Typography>
        </Stack>
      )}

      {/* Proportional Risk Strip */}
      <Box
        sx={{
          display: "flex",
          height: 6,
          borderRadius: "var(--radius-pill)",
          overflow: "hidden",
          mt: 1.25,
          bgcolor: "var(--surface-subtle)",
        }}
      >
        {RISK_LEVELS.map((lvl) => {
          const pct = (summary.miles_by_risk[lvl] / totalMiles) * 100;
          if (pct <= 0) return null;
          return (
            <Box
              key={lvl}
              sx={{ width: `${pct}%`, bgcolor: palette[lvl].color }}
              title={`${lvl}: ${summary.miles_by_risk[lvl]} mi`}
            />
          );
        })}
      </Box>

      <Stack
        direction="row"
        justifyContent="space-between"
        className="tabular-nums"
        sx={{ mt: 1, fontSize: "0.72rem", color: "var(--text-secondary)" }}
      >
        <span>{route.distance_miles.toFixed(0)} mi</span>
        <span>{formatDuration(route.duration_seconds)}</span>
        <span>Sev: {summary.severe_miles} mi</span>
        <span>High: {summary.high_miles} mi</span>
      </Stack>
    </Box>
  );
}
