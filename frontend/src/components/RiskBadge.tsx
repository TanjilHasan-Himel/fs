import { Box } from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import DoNotDisturbOnRoundedIcon from "@mui/icons-material/DoNotDisturbOnRounded";
import { getRiskPalette } from "../theme/riskPalette";
import type { RiskLevel, ThemeMode } from "../types/routing";

interface RiskBadgeProps {
  level: RiskLevel;
  themeMode: ThemeMode;
  compact?: boolean;
}

export function RiskIcon({ level, size = 14 }: { level: RiskLevel; size?: number }) {
  const sx = { fontSize: size };
  if (level === "Low") return <CheckCircleOutlineIcon sx={sx} />;
  if (level === "Moderate") return <InfoOutlinedIcon sx={sx} />;
  if (level === "High") return <WarningAmberRoundedIcon sx={sx} />;
  if (level === "Severe") return <BoltRoundedIcon sx={sx} />;
  return <DoNotDisturbOnRoundedIcon sx={sx} />;
}

export function RiskBadge({ level, themeMode, compact = false }: RiskBadgeProps) {
  const palette = getRiskPalette(themeMode)[level];
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        px: compact ? 0.75 : 1,
        py: 0.25,
        borderRadius: "var(--radius-pill)",
        backgroundColor: palette.bg,
        color: palette.color,
        border: `1px solid color-mix(in srgb, ${palette.color} 30%, transparent)`,
        fontSize: "0.7rem",
        fontWeight: 700,
        lineHeight: 1.4,
        letterSpacing: "0.02em",
        whiteSpace: "nowrap",
      }}
    >
      <RiskIcon level={level} size={13} />
      {compact ? palette.short : level}
    </Box>
  );
}
