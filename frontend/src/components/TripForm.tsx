import {
  Autocomplete,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import RouteRoundedIcon from "@mui/icons-material/RouteRounded";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";
import { usePlaceSuggestions } from "../hooks/usePlaceSuggestions";
import type { IntervalMiles } from "../types/routing";
import { FREIGHT_PRESETS, type TripPreset } from "../utils/presets";

interface TripFormProps {
  origin: string;
  destination: string;
  departureLocal: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  loading: boolean;
  onOriginChange: (val: string) => void;
  onDestinationChange: (val: string) => void;
  onDepartureChange: (val: string) => void;
  onWeightChange: (val: number) => void;
  onIntervalChange: (val: IntervalMiles) => void;
  onSwap: () => void;
  onSubmit: () => void;
  onSelectPreset: (preset: TripPreset) => void;
}

const WEIGHT_CHIPS = [20000, 35000, 45000];

export function TripForm(props: TripFormProps) {
  const originOptions = usePlaceSuggestions(props.origin);
  const destOptions = usePlaceSuggestions(props.destination);

  return (
    <Stack spacing={1.5}>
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
              onClick={() => props.onSelectPreset(preset)}
              sx={{ borderColor: "var(--border-hairline)", fontSize: "0.7rem" }}
            />
          ))}
        </Stack>
      </Box>

      <Box sx={{ position: "relative" }}>
        <Stack spacing={1}>
          <Autocomplete
            freeSolo
            size="small"
            options={originOptions}
            inputValue={props.origin}
            onInputChange={(_, v) => props.onOriginChange(v)}
            renderInput={(params) => (
              <TextField {...params} label="Origin" placeholder="City, State" fullWidth />
            )}
          />
          <Autocomplete
            freeSolo
            size="small"
            options={destOptions}
            inputValue={props.destination}
            onInputChange={(_, v) => props.onDestinationChange(v)}
            renderInput={(params) => (
              <TextField {...params} label="Destination" placeholder="City, State" fullWidth />
            )}
          />
        </Stack>
        <Tooltip title="Swap origin & destination">
          <IconButton
            size="small"
            onClick={props.onSwap}
            aria-label="Swap origin and destination"
            sx={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              bgcolor: "var(--surface-elevated)",
              border: "1px solid var(--border-hairline)",
              zIndex: 2,
            }}
          >
            <SwapVertRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <TextField
        size="small"
        label="Departure (Local)"
        type="datetime-local"
        value={props.departureLocal}
        onChange={(e) => props.onDepartureChange(e.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
        fullWidth
      />

      <Box>
        <TextField
          size="small"
          label="Load Weight"
          type="number"
          value={Number.isNaN(props.loadWeightLb) ? "" : props.loadWeightLb}
          onChange={(e) => props.onWeightChange(Math.max(0, Number(e.target.value)))}
          slotProps={{
            input: {
              endAdornment: <InputAdornment position="end">lb</InputAdornment>,
              className: "tabular-nums",
            },
          }}
          fullWidth
        />
        <Stack direction="row" spacing={0.75} mt={0.75} alignItems="center">
          {WEIGHT_CHIPS.map((w) => (
            <Chip
              key={w}
              label={`${w / 1000}k lb`}
              size="small"
              color={props.loadWeightLb === w ? "primary" : "default"}
              variant={props.loadWeightLb === w ? "filled" : "outlined"}
              onClick={() => props.onWeightChange(w)}
              sx={{ height: 24 }}
            />
          ))}
          <Typography variant="caption" color="text.secondary" sx={{ ml: "auto", fontSize: "0.68rem" }}>
            Live what-if
          </Typography>
        </Stack>
      </Box>

      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          Sample Every
        </Typography>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={props.intervalMiles}
          onChange={(_, val) => val && props.onIntervalChange(val)}
        >
          {[10, 25, 50].map((mi) => (
            <ToggleButton key={mi} value={mi} sx={{ px: 1.5, py: 0.4, fontSize: "0.75rem" }}>
              {mi} mi
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      <Button
        variant="contained"
        fullWidth
        disabled={props.loading}
        startIcon={<RouteRoundedIcon />}
        onClick={props.onSubmit}
        sx={{
          py: 1,
          borderRadius: "var(--radius-md)",
          bgcolor: "var(--accent-primary)",
          color: "var(--accent-primary-contrast)",
          "&:hover": { opacity: 0.92, bgcolor: "var(--accent-primary)" },
        }}
      >
        {props.loading ? "Analyzing Corridor..." : "Analyze Routes"}
      </Button>
    </Stack>
  );
}
