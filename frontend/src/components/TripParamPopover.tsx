import { Chip, InputAdornment, Popover, Stack, TextField, Typography } from "@mui/material";
import type { IntervalMiles } from "../types/routing";
import { SegmentedPills } from "./SegmentedPills";

interface TripParamPopoverProps {
  kind: "dep" | "weight" | "interval" | null;
  anchorEl: HTMLElement | null;
  departureLocal: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  onClose: () => void;
  onDepartureChange: (val: string) => void;
  onWeightChange: (val: number) => void;
  onIntervalChange: (val: IntervalMiles) => void;
}

const WEIGHT_CHIPS = [20000, 35000, 45000];
const INTERVAL_OPTIONS = [
  { value: 10 as IntervalMiles, label: "10 mi" },
  { value: 25 as IntervalMiles, label: "25 mi" },
  { value: 50 as IntervalMiles, label: "50 mi" },
];

export function TripParamPopover(props: TripParamPopoverProps) {
  return (
    <Popover
      open={Boolean(props.anchorEl)}
      anchorEl={props.anchorEl}
      onClose={props.onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      slotProps={{
        paper: { sx: { p: 1.5, mt: 0.75, borderRadius: "14px", width: 260, boxShadow: "var(--shadow-panel)" } },
      }}
    >
      {props.kind === "dep" && (
        <TextField
          size="small"
          label="Departure (Local)"
          type="datetime-local"
          value={props.departureLocal}
          onChange={(e) => props.onDepartureChange(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          fullWidth
        />
      )}
      {props.kind === "weight" && (
        <Stack spacing={1}>
          <TextField
            size="small"
            label="Load Weight"
            type="number"
            value={Number.isNaN(props.loadWeightLb) ? "" : props.loadWeightLb}
            onChange={(e) =>
              props.onWeightChange(
                e.target.value === "" ? Number.NaN : Math.min(200000, Math.max(0, Number(e.target.value)))
              )
            }
            slotProps={{
              input: { endAdornment: <InputAdornment position="end">lb</InputAdornment>, className: "tabular-nums" },
            }}
            fullWidth
          />
          <Stack direction="row" spacing={0.75}>
            {WEIGHT_CHIPS.map((w) => (
              <Chip
                key={w}
                label={`${w / 1000}k`}
                size="small"
                color={props.loadWeightLb === w ? "primary" : "default"}
                onClick={() => props.onWeightChange(w)}
              />
            ))}
          </Stack>
        </Stack>
      )}
      {props.kind === "interval" && (
        <Stack spacing={0.75}>
          <Typography variant="caption" color="text.secondary" fontWeight={600}>
            Checkpoint Sampling Interval
          </Typography>
          <SegmentedPills
            value={props.intervalMiles}
            options={INTERVAL_OPTIONS}
            onChange={props.onIntervalChange}
          />
        </Stack>
      )}
    </Popover>
  );
}
