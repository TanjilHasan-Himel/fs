import { Box, Chip, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import type { IntervalMiles } from "../types/routing";

interface TripSummaryHeaderProps {
  origin: string;
  destination: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  onEdit: () => void;
  onCollapse: () => void;
  onWeightChange: (val: number) => void;
}

const WEIGHT_CHIPS = [20000, 35000, 45000];

export function TripSummaryHeader(props: TripSummaryHeaderProps) {
  return (
    <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid var(--border-hairline)" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, flex: 1 }}>
          {props.origin} → {props.destination}
        </Typography>
        <Stack direction="row" spacing={0.25}>
          <Tooltip title="Edit trip parameters">
            <IconButton size="small" onClick={props.onEdit} aria-label="Edit trip">
              <EditRoundedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Collapse panel">
            <IconButton size="small" onClick={props.onCollapse} aria-label="Collapse rail">
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack direction="row" alignItems="center" spacing={0.75} mt={1} flexWrap="wrap">
        {WEIGHT_CHIPS.map((w) => {
          const active = props.loadWeightLb === w;
          return (
            <Chip
              key={w}
              label={`${w / 1000}k lb`}
              size="small"
              onClick={() => props.onWeightChange(w)}
              sx={{
                height: 24,
                bgcolor: active ? "var(--accent-primary)" : "var(--surface-pill)",
                color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                "&:hover": {
                  bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill-hover)",
                },
              }}
            />
          );
        })}
        <Typography
          variant="caption"
          className="tabular-nums"
          sx={{ ml: "auto", color: "var(--text-secondary)", fontWeight: 600 }}
        >
          {(Number.isFinite(props.loadWeightLb) ? props.loadWeightLb : 0).toLocaleString()} lb •{" "}
          {props.intervalMiles} mi
        </Typography>
      </Stack>
    </Box>
  );
}
