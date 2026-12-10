import { Box, Stack, Typography } from "@mui/material";
import { FREIGHT_PRESETS, type TripPreset } from "../utils/presets";

interface ScenarioPillsProps {
  onSelectPreset: (preset: TripPreset) => void;
}

export function ScenarioPills({ onSelectPreset }: ScenarioPillsProps) {
  return (
    <Box sx={{ pt: 0.25 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, fontSize: "0.68rem" }}>
        Quick test routes
      </Typography>
      <Stack direction="row" flexWrap="wrap" gap={0.6} mt={0.6}>
        {FREIGHT_PRESETS.map((preset) => (
          <Box
            key={preset.label}
            component="button"
            type="button"
            onClick={() => onSelectPreset(preset)}
            sx={{
              border: "1px solid var(--border-hairline)",
              bgcolor: "var(--surface-hover)",
              color: "var(--text-primary)",
              borderRadius: "8px",
              px: 1,
              py: 0.45,
              fontSize: "0.7rem",
              fontWeight: 600,
              fontFamily: "var(--font-sans)",
              cursor: "pointer",
              transition: "background-color 120ms ease, border-color 120ms ease",
              "&:hover": {
                bgcolor: "var(--surface-selected)",
                borderColor: "var(--accent-primary)",
              },
            }}
          >
            {preset.label}
          </Box>
        ))}
      </Stack>
    </Box>
  );
}
