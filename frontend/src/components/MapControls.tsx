import { IconButton, Stack, Tooltip } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import type { ThemeMode } from "../types/routing";

interface MapControlsProps {
  themeMode: ThemeMode;
  hasRoutes: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitAll: () => void;
  onToggleTheme: () => void;
}

const circleBtnSx = {
  width: 38,
  height: 38,
  bgcolor: "var(--surface-card)",
  color: "var(--text-primary)",
  border: "1px solid var(--border-hairline)",
  boxShadow: "var(--shadow-card)",
  "&:hover": { bgcolor: "var(--surface-pill)" },
};

export function MapControls(props: MapControlsProps) {
  return (
    <Stack
      spacing={1}
      sx={{
        position: "fixed",
        right: "var(--space-4)",
        bottom: { xs: "calc(45vh + 84px)", md: 36 },
        zIndex: "var(--z-panel)",
      }}
    >
      <Tooltip title={props.themeMode === "light" ? "Night Driving Mode" : "Daylight Map Mode"} placement="left">
        <IconButton sx={circleBtnSx} onClick={props.onToggleTheme} aria-label="Toggle map theme">
          {props.themeMode === "light" ? <DarkModeRoundedIcon fontSize="small" /> : <LightModeRoundedIcon fontSize="small" />}
        </IconButton>
      </Tooltip>

      {props.hasRoutes && (
        <Tooltip title="Recenter on all routes" placement="left">
          <IconButton sx={circleBtnSx} onClick={props.onFitAll} aria-label="Fit all routes">
            <MyLocationRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      <Stack spacing={0.5}>
        <Tooltip title="Zoom in" placement="left">
          <IconButton sx={circleBtnSx} onClick={props.onZoomIn} aria-label="Zoom in">
            <AddRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Zoom out" placement="left">
          <IconButton sx={circleBtnSx} onClick={props.onZoomOut} aria-label="Zoom out">
            <RemoveRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
