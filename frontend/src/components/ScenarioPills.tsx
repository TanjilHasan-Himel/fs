import { Box, Stack, Typography } from "@mui/material";
import NorthEastRoundedIcon from "@mui/icons-material/NorthEastRounded";
import { FREIGHT_PRESETS, type TripPreset } from "../utils/presets";

interface ScenarioPillsProps {
  onSelectPreset: (preset: TripPreset) => void;
}

export function ScenarioPills({ onSelectPreset }: ScenarioPillsProps) {
  return (
    <Box sx={{ pt: 0.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, fontSize: "0.68rem", px: 0.5 }}>
        Sample corridors
      </Typography>
      <Stack spacing={0.25} mt={0.4}>
        {FREIGHT_PRESETS.map((preset) => (
          <Box
            key={preset.label}
            component="button"
            type="button"
            onClick={() => onSelectPreset(preset)}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              border: 0,
              bgcolor: "transparent",
              color: "var(--text-primary)",
              borderRadius: "8px",
              px: 1,
              py: 0.65,
              fontSize: "0.75rem",
              fontWeight: 500,
              fontFamily: "var(--font-sans)",
              textAlign: "left",
              cursor: "pointer",
              transition: "background-color 120ms ease, color 120ms ease",
              "&:hover": {
                bgcolor: "var(--surface-pill)",
                color: "var(--accent-primary)",
              },
              "&:hover .scenario-arrow": { opacity: 1, transform: "translate(1px, -1px)" },
            }}
          >
            <span>{preset.label}</span>
            <NorthEastRoundedIcon
              className="scenario-arrow"
              sx={{ fontSize: 14, opacity: 0.35, transition: "opacity 120ms ease, transform 120ms ease" }}
            />
          </Box>
        ))}
      </Stack>
    </Box>
  );
}
