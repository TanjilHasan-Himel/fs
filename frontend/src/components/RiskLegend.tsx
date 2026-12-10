import { useState } from "react";
import { Box, Collapse, Stack, Typography } from "@mui/material";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { RISK_LEVELS } from "../theme/riskPalette";
import type { RiskLevel, ThemeMode } from "../types/routing";
import { RiskBadge } from "./RiskBadge";

interface RiskLegendProps {
  themeMode: ThemeMode;
}

const RULE_HINTS: Record<RiskLevel, string> = {
  Low: "Wind <25 • Rain <0.10 • Snow <0.5",
  Moderate: "Wind 25–34 • Rain 0.10–0.24 • Snow 0.5–0.9",
  High: "Wind 35–44 • Rain 0.25–0.49 • Snow 1.0–1.9",
  Severe: "Wind 45–54 (or 35–44 + >40k lb)",
  "No Travel": "Wind >=55 (or 45–54 + >30k lb)",
};

export function RiskLegend({ themeMode }: RiskLegendProps) {
  const [open, setOpen] = useState(false);

  return (
    <Box
      className={open ? "floating-card" : "floating-pill"}
      sx={{
        position: "fixed",
        top: "var(--space-4)",
        right: "var(--space-4)",
        zIndex: "var(--z-panel)",
        px: 1.75,
        py: 0.85,
        minWidth: 148,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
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
          Risk Legend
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
  );
}
