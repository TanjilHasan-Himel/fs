import { Box, IconButton, Stack, Tooltip } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FitScreenRoundedIcon from "@mui/icons-material/FitScreenRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import type { HeatmapMetric } from "../types/routing";
import { RiskLegend } from "./RiskLegend";

interface MapControlsProps {
  metric: HeatmapMetric;
  is3D: boolean;
  hasRoutes: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitAll: () => void;
  onLocateMe: () => void;
  onToggle3D: () => void;
}

const iconBtnSx = {
  width: 30,
  height: 30,
  color: "var(--text-primary)",
  fontSize: "0.7rem",
  fontWeight: 800,
  "&:hover": { bgcolor: "var(--surface-pill)" },
};

export function MapControls(props: MapControlsProps) {
  return (
    <Stack
      spacing={0.85}
      alignItems="flex-end"
      sx={{
        position: "fixed",
        right: "var(--space-4)",
        bottom: { xs: "calc(45vh + 76px)", md: "26px" },
        zIndex: "var(--z-panel)",
      }}
    >
      <Box className="floating-pill" sx={{ display: "inline-flex", alignItems: "center", px: 0.75, py: 0.35, gap: 0.25 }}>
        <Tooltip title="Zoom out">
          <IconButton sx={iconBtnSx} onClick={props.onZoomOut} aria-label="Zoom out">
            <RemoveRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Zoom in">
          <IconButton sx={iconBtnSx} onClick={props.onZoomIn} aria-label="Zoom in">
            <AddRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title={props.is3D ? "2D Top View" : "3D Perspective"}>
          <IconButton
            sx={{
              ...iconBtnSx,
              bgcolor: props.is3D ? "var(--accent-primary)" : "transparent",
              color: props.is3D ? "var(--accent-primary-contrast)" : "var(--text-primary)",
              "&:hover": { bgcolor: props.is3D ? "var(--accent-primary-hover)" : "var(--surface-pill)" },
            }}
            onClick={props.onToggle3D}
            aria-label="Toggle 3D view"
          >
            {props.is3D ? "3D" : "2D"}
          </IconButton>
        </Tooltip>
        <Tooltip title="My current location">
          <IconButton sx={iconBtnSx} onClick={props.onLocateMe} aria-label="My location">
            <MyLocationRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        {props.hasRoutes && (
          <Tooltip title="Fit all routes">
            <IconButton sx={iconBtnSx} onClick={props.onFitAll} aria-label="Fit all routes">
              <FitScreenRoundedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      <RiskLegend metric={props.metric} />
    </Stack>
  );
}
