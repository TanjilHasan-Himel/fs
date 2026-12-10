import { useState } from "react";
import { Box, Collapse, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import CenterFocusStrongRoundedIcon from "@mui/icons-material/CenterFocusStrongRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import { RISK_LEVELS } from "../theme/riskPalette";
import type { RiskLevel, ThemeMode } from "../types/routing";
import { RiskBadge } from "./RiskBadge";

interface RiskLegendProps {
  themeMode: ThemeMode;
  hasRoutes: boolean;
  onFitAll: () => void;
}

const RULE_HINTS: Record<RiskLevel, string> = {
  Low: "Wind <25 • Rain <0.10 • Snow <0.5",
  Moderate: "Wind 25–34 • Rain 0.10–0.24 • Snow 0.5–0.9",
  High: "Wind 35–44 • Rain 0.25–0.49 • Snow 1.0–1.9",
  Severe: "Wind 45–54 (or 35–44 + >40k lb)",
  "No Travel": "Wind >=55 (or 45–54 + >30k lb)",
};

export function RiskLegend({ themeMode, hasRoutes, onFitAll }: RiskLegendProps) {
  const [open, setOpen] = useState(false);

  return (
    <Stack
      spacing={1}
      alignItems="flex-end"
      sx={{
        position: "fixed",
        top: "var(--space-4)",
        right: "var(--space-4)",
        zIndex: "var(--z-panel)",
      }}
    >
      <Stack direction="row" spacing={1}>
        {hasRoutes && (
          <Tooltip title="Fit all routes in view">
            <IconButton
              className="glass-panel"
              size="small"
              onClick={onFitAll}
              aria-label="Fit all routes"
              sx={{ width: 36, height: 36, borderRadius: "var(--radius-md)" }}
            >
              <CenterFocusStrongRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}

        <Box
          className="glass-panel"
          sx={{
            px: 1.5,
            py: 0.75,
            borderRadius: "var(--radius-md)",
            minWidth: 164,
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            role="button"
            tabIndex={0}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setOpen((o) => !o);
              }
            }}
            sx={{ cursor: "pointer" }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700 }}>
              Risk Thresholds
            </Typography>
            {open ? <ExpandLessRoundedIcon fontSize="small" /> : <ExpandMoreRoundedIcon fontSize="small" />}
          </Stack>

          <Collapse in={open}>
            <Stack spacing={0.75} mt={1}>
              {RISK_LEVELS.map((lvl) => (
                <Stack key={lvl} spacing={0.25}>
                  <RiskBadge level={lvl} themeMode={themeMode} />
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.66rem" }}>
                    {RULE_HINTS[lvl]}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Collapse>
        </Box>
      </Stack>
    </Stack>
  );
}
