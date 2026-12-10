import { IconButton, Stack, Tooltip } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import FitScreenRoundedIcon from "@mui/icons-material/FitScreenRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import type { ThemeMode } from "../types/routing";

interface MapControlsProps {
  themeMode: ThemeMode;
  is3D: boolean;
  hasRoutes: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitAll: () => void;
  onLocateMe: () => void;
  onToggle3D: () => void;
  onToggleTheme: () => void;
}

const circleBtnSx = {
  width: 38,
  height: 38,
  bgcolor: "var(--surface-card)",
  color: "var(--text-primary)",
  border: "1px solid var(--border-hairline)",
  boxShadow: "var(--shadow-card)",
  fontSize: "0.72rem",
  fontWeight: 800,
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
      <Tooltip title={props.is3D ? "Switch to 2D Top View" : "Switch to 3D Perspective"} placement="left">
        <IconButton
          sx={{
            ...circleBtnSx,
            bgcolor: props.is3D ? "var(--accent-primary)" : "var(--surface-card)",
            color: props.is3D ? "var(--accent-primary-contrast)" : "var(--text-primary)",
            "&:hover": { bgcolor: props.is3D ? "var(--accent-primary-hover)" : "var(--surface-pill)" },
          }}
          onClick={props.onToggle3D}
          aria-label="Toggle 3D view"
        >
          {props.is3D ? "3D" : "2D"}
        </IconButton>
      </Tooltip>

      <Tooltip title={props.themeMode === "light" ? "Night Driving Mode" : "Daylight Map Mode"} placement="left">
        <IconButton sx={circleBtnSx} onClick={props.onToggleTheme} aria-label="Toggle map theme">
          {props.themeMode === "light" ? <DarkModeRoundedIcon fontSize="small" /> : <LightModeRoundedIcon fontSize="small" />}
        </IconButton>
      </Tooltip>

      <Tooltip title="Go to my current location" placement="left">
        <IconButton sx={circleBtnSx} onClick={props.onLocateMe} aria-label="My location">
          <MyLocationRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      {props.hasRoutes && (
        <Tooltip title="Fit all routes" placement="left">
          <IconButton sx={circleBtnSx} onClick={props.onFitAll} aria-label="Fit all routes">
            <FitScreenRoundedIcon fontSize="small" />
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
