import { Box, Chip, Stack, Typography } from "@mui/material";
import { FREIGHT_PRESETS, type TripPreset } from "../utils/presets";

interface ScenarioPillsProps {
  onSelectPreset: (preset: TripPreset) => void;
}

export function ScenarioPills({ onSelectPreset }: ScenarioPillsProps) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        Quick Scenarios
      </Typography>
      <Stack direction="row" flexWrap="wrap" gap={0.75} mt={0.5}>
        {FREIGHT_PRESETS.map((preset) => (
          <Chip
            key={preset.label}
            label={preset.label}
            size="small"
            variant="outlined"
            clickable
            onClick={() => onSelectPreset(preset)}
            sx={{ borderColor: "var(--border-hairline)", fontSize: "0.7rem" }}
          />
        ))}
      </Stack>
    </Box>
  );
}
