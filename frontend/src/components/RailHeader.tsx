import { Box, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import type { ThemeMode } from "../types/routing";

interface RailHeaderProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onCollapse: () => void;
}

export function RailHeader({ themeMode, onToggleTheme, onCollapse }: RailHeaderProps) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{ px: 2, py: 1.5, borderBottom: "1px solid var(--border-hairline)" }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: "var(--radius-sm)",
            bgcolor: "var(--accent-soft)",
            color: "var(--accent-primary)",
            display: "grid",
            placeItems: "center",
          }}
        >
          <LocalShippingRoundedIcon sx={{ fontSize: 18 }} />
        </Box>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
            Spotter Dispatch
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.68rem" }}>
            Weather-Aware Freight Routing
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" spacing={0.5}>
        <Tooltip title="Toggle Dark/Light mode">
          <IconButton onClick={onToggleTheme} size="small" aria-label="Toggle theme">
            {themeMode === "dark" ? (
              <LightModeRoundedIcon fontSize="small" />
            ) : (
              <DarkModeRoundedIcon fontSize="small" />
            )}
          </IconButton>
        </Tooltip>
        <Tooltip title="Collapse panel">
          <IconButton onClick={onCollapse} size="small" aria-label="Collapse rail">
            <ChevronLeftRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
