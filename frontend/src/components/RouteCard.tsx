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
        p: 1.35,
        borderRadius: "var(--radius-md)",
        cursor: "pointer",
        backgroundColor: selected ? "var(--surface-selected)" : "var(--surface-card)",
        borderLeft: selected ? "4px solid var(--accent-primary)" : "4px solid transparent",
        borderTop: "1px solid var(--border-hairline)",
        borderRight: "1px solid var(--border-hairline)",
        borderBottom: "1px solid var(--border-hairline)",
        transition: "background-color 140ms ease, border-color 140ms ease",
        "&:hover": { backgroundColor: selected ? "var(--surface-selected)" : "var(--surface-hover)" },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Stack direction="row" alignItems="center" spacing={0.75} minWidth={0}>
          <Typography variant="subtitle2" className="tabular-nums" sx={{ fontWeight: 700 }}>
            {formatDuration(route.duration_seconds)}
          </Typography>
          <Typography variant="caption" noWrap sx={{ color: "var(--text-secondary)", fontWeight: 600 }}>
            • {route.name}
          </Typography>
          {route.is_recommended && (
            <Chip
              size="small"
              icon={<VerifiedRoundedIcon sx={{ fontSize: "13px !important" }} />}
              label={summary.has_no_travel ? "Safest" : "Best"}
              sx={{
                height: 20,
                fontSize: "0.66rem",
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
        sx={{ display: "block", mt: 0.4, color: "var(--text-secondary)", fontSize: "0.72rem" }}
      >
        {route.distance_miles.toFixed(0)} mi • {route.recommendation_reason}
      </Typography>

      {summary.has_no_travel && (
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="flex-start"
          sx={{
            mt: 0.85,
            p: 0.75,
            borderRadius: "var(--radius-sm)",
            bgcolor: "var(--risk-no-travel-bg)",
          }}
        >
          <WarningRoundedIcon sx={{ fontSize: 15, color: "var(--risk-no-travel)", mt: 0.1 }} />
          <Typography variant="caption" sx={{ color: "var(--text-primary)", fontSize: "0.7rem" }}>
            <strong>NO TRAVEL:</strong> {summary.no_travel_reasons[0] || "Hazardous weather threshold exceeded"}
          </Typography>
        </Stack>
      )}

      <Box
        sx={{
          display: "flex",
          height: 5,
          borderRadius: "var(--radius-pill)",
          overflow: "hidden",
          mt: 1,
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
