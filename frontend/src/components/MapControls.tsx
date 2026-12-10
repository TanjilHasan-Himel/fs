import { Box, IconButton, Tooltip } from "@mui/material";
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
    <>
      <Box
        className="floating-pill"
        sx={{
          position: "fixed",
          top: { xs: "12px", md: "auto" },
          left: { xs: "60px", md: "auto" },
          right: { xs: "auto", md: "var(--space-4)" },
          bottom: { xs: "auto", md: "68px" },
          height: { xs: 40, md: 38 },
          zIndex: "var(--z-panel)",
          display: "inline-flex",
          alignItems: "center",
          px: { xs: 0.6, md: 0.75 },
          gap: { xs: 0.1, md: 0.25 },
        }}
      >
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

      <Box
        sx={{
          position: "fixed",
          top: { xs: "60px", md: "auto" },
          left: { xs: "12px", md: "auto" },
          right: { xs: "auto", md: "var(--space-4)" },
          bottom: { xs: "auto", md: "24px" },
          zIndex: "var(--z-panel)",
        }}
      >
        <RiskLegend metric={props.metric} />
      </Box>
    </>
  );
}
