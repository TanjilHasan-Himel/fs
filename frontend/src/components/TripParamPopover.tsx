import { Box, InputAdornment, Popover, Stack, TextField, Typography } from "@mui/material";
import type { IntervalMiles } from "../types/routing";
import { DeparturePicker } from "./DeparturePicker";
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
  const widthByKind = props.kind === "dep" ? 284 : props.kind === "weight" ? 240 : 228;

  return (
    <Popover
      open={Boolean(props.anchorEl)}
      anchorEl={props.anchorEl}
      onClose={props.onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      slotProps={{
        paper: {
          sx: {
            p: 1.75,
            mt: 0.75,
            borderRadius: "14px",
            width: widthByKind,
            boxShadow: "var(--shadow-panel)",
          },
        },
      }}
    >
      {props.kind === "dep" && (
        <DeparturePicker
          valueLocal={props.departureLocal}
          onChange={props.onDepartureChange}
          onClose={props.onClose}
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
              input: {
                endAdornment: <InputAdornment position="end">lb</InputAdornment>,
                className: "tabular-nums",
              },
            }}
            sx={{
              "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": {
                WebkitAppearance: "none",
                margin: 0,
              },
              "& input[type=number]": { MozAppearance: "textfield" },
            }}
            fullWidth
          />
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 0.6 }}>
            {WEIGHT_CHIPS.map((w) => {
              const active = props.loadWeightLb === w;
              return (
                <Box
                  key={w}
                  component="button"
                  type="button"
                  onClick={() => props.onWeightChange(w)}
                  className="tabular-nums"
                  sx={{
                    border: 0,
                    borderRadius: "8px",
                    py: 0.55,
                    fontSize: "0.72rem",
                    fontWeight: active ? 700 : 600,
                    cursor: "pointer",
                    bgcolor: active ? "var(--accent-primary)" : "var(--surface-pill)",
                    color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                    transition: "background-color 120ms ease",
                    "&:hover": { bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill-hover)" },
                  }}
                >
                  {w / 1000}k lb
                </Box>
              );
            })}
          </Box>
        </Stack>
      )}

      {props.kind === "interval" && (
        <Stack spacing={0.85}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, fontSize: "0.72rem" }}>
            Checkpoint Sampling
          </Typography>
          <SegmentedPills
            fullWidth
            value={props.intervalMiles}
            options={INTERVAL_OPTIONS}
            onChange={props.onIntervalChange}
          />
        </Stack>
      )}
    </Popover>
  );
}
