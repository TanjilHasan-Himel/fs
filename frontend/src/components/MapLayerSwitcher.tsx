import { Box, Stack, Typography } from "@mui/material";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import type { MapBasemap } from "../types/routing";

interface MapLayerSwitcherProps {
  basemap: MapBasemap;
  onChangeBasemap: (next: MapBasemap) => void;
}

const MODES: { value: MapBasemap; label: string; shortLabel: string; bg: string }[] = [
  { value: "liberty", label: "Map", shortLabel: "Map", bg: "linear-gradient(135deg, #e2e8f0 0%, #bfdbfe 55%, #bbf7d0 100%)" },
  { value: "satellite", label: "Satellite", shortLabel: "Sat", bg: "linear-gradient(135deg, #1e3a2f 0%, #2b4c3b 50%, #0f172a 100%)" },
  { value: "dark", label: "Night", shortLabel: "Dark", bg: "linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #334155 100%)" },
];

export function MapLayerSwitcher({ basemap, onChangeBasemap }: MapLayerSwitcherProps) {
  const currentIdx = MODES.findIndex((m) => m.value === basemap);
  const nextMode = MODES[(currentIdx + 1) % MODES.length];
  const current = MODES[currentIdx] ?? MODES[0];

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onChangeBasemap(nextMode.value)}
      aria-label={`Switch map style (current: ${current.label}, next: ${nextMode.label})`}
      sx={{
        position: "fixed",
        left: { xs: "12px", md: "var(--space-4)" },
        top: { xs: "12px", md: "auto" },
        bottom: { xs: "auto", md: "20px" },
        zIndex: "var(--z-panel)",
        width: { xs: 40, md: 62 },
        height: { xs: 40, md: 62 },
        p: 0,
        borderRadius: { xs: "10px", md: "12px" },
        border: "2px solid var(--surface-card)",
        boxShadow: "var(--shadow-panel)",
        background: nextMode.bg,
        cursor: "pointer",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        transition: "transform 120ms ease",
        "&:hover": { transform: "scale(1.04)" },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="center"
        spacing={0.4}
        sx={{ width: "100%", py: 0.4, bgcolor: "rgba(15, 23, 42, 0.72)", color: "#ffffff" }}
      >
        <LayersRoundedIcon sx={{ fontSize: 12 }} />
        <Typography sx={{ fontSize: "0.62rem", fontWeight: 700, lineHeight: 1, display: { xs: "inline", md: "none" } }}>
          {nextMode.shortLabel}
        </Typography>
        <Typography sx={{ fontSize: "0.64rem", fontWeight: 700, lineHeight: 1, display: { xs: "none", md: "inline" } }}>
          {nextMode.label}
        </Typography>
      </Stack>
    </Box>
  );
}
