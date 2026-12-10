import { Box, IconButton, Stack, Tooltip, Typography } from "@mui/material";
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

const WEIGHT_TABS = [20000, 35000, 45000];

export function TripSummaryHeader(props: TripSummaryHeaderProps) {
  return (
    <Box sx={{ px: 2, pt: 1.5, pb: 1, borderBottom: "1px solid var(--border-hairline)" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
        <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, flex: 1 }}>
          {props.origin} → {props.destination}
        </Typography>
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

      <Stack direction="row" alignItems="center" spacing={1.5} mt={0.75}>
        {WEIGHT_TABS.map((w) => {
          const active = props.loadWeightLb === w;
          return (
            <Box
              key={w}
              component="button"
              type="button"
              onClick={() => props.onWeightChange(w)}
              sx={{
                border: 0,
                background: "transparent",
                cursor: "pointer",
                p: 0,
                pb: 0.4,
                fontSize: "0.74rem",
                fontFamily: "var(--font-mono)",
                fontWeight: active ? 700 : 500,
                color: active ? "var(--accent-primary)" : "var(--text-secondary)",
                borderBottom: active ? "2px solid var(--accent-primary)" : "2px solid transparent",
                transition: "color 120ms ease, border-color 120ms ease",
                "&:hover": { color: "var(--text-primary)" },
              }}
            >
              {w / 1000}k lb
            </Box>
          );
        })}
        <Typography
          variant="caption"
          className="tabular-nums"
          sx={{ ml: "auto", color: "var(--text-muted)", fontSize: "0.7rem" }}
        >
          {props.intervalMiles} mi step
        </Typography>
      </Stack>
    </Box>
  );
}
