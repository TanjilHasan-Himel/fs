import { Box, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import type { IntervalMiles } from "../types/routing";
import { SegmentedPills } from "./SegmentedPills";

interface TripSummaryHeaderProps {
  origin: string;
  destination: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  onEdit: () => void;
  onCollapse: () => void;
  onWeightChange: (val: number) => void;
}

const WEIGHT_OPTIONS = [
  { value: 20000, label: "20k lb" },
  { value: 35000, label: "35k lb" },
  { value: 45000, label: "45k lb" },
];

export function TripSummaryHeader(props: TripSummaryHeaderProps) {
  return (
    <Box sx={{ px: 2.5, pt: 2, pb: 1.5, borderBottom: "1px solid var(--border-hairline)" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, fontSize: "0.95rem", flex: 1 }}>
          {props.origin} → {props.destination}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          <Tooltip title="Edit trip">
            <IconButton size="small" onClick={props.onEdit} aria-label="Edit trip">
              <EditRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Hide panel">
            <IconButton size="small" onClick={props.onCollapse} aria-label="Collapse rail">
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5} mt={1.25}>
        <SegmentedPills
          value={props.loadWeightLb}
          options={WEIGHT_OPTIONS}
          onChange={props.onWeightChange}
        />
        <Typography
          variant="caption"
          className="tabular-nums"
          sx={{ color: "var(--text-secondary)", fontWeight: 600, fontSize: "0.72rem", whiteSpace: "nowrap" }}
        >
          Every {props.intervalMiles} mi
        </Typography>
      </Stack>
    </Box>
  );
}
