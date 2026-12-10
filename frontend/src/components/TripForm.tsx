import { useState } from "react";
import { Autocomplete, Box, Button, IconButton, InputBase, Stack, Tooltip, Typography } from "@mui/material";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import ScaleRoundedIcon from "@mui/icons-material/ScaleRounded";
import StraightenRoundedIcon from "@mui/icons-material/StraightenRounded";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";
import { usePlaceSuggestions } from "../hooks/usePlaceSuggestions";
import type { IntervalMiles } from "../types/routing";
import type { TripPreset } from "../utils/presets";
import { ScenarioPills } from "./ScenarioPills";
import { TripParamPopover } from "./TripParamPopover";

interface TripFormProps {
  origin: string;
  destination: string;
  departureLocal: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  loading: boolean;
  showPresets: boolean;
  hasRoutes: boolean;
  onOriginChange: (val: string) => void;
  onDestinationChange: (val: string) => void;
  onDepartureChange: (val: string) => void;
  onWeightChange: (val: number) => void;
  onIntervalChange: (val: IntervalMiles) => void;
  onSwap: () => void;
  onUseMyLocation: () => void;
  onCollapse: () => void;
  onCancelEdit: () => void;
  onSubmit: () => void;
  onSelectPreset: (preset: TripPreset) => void;
}

const inputBoxSx = {
  bgcolor: "var(--surface-pill)",
  borderRadius: "10px",
  border: "1.5px solid transparent",
  transition: "border-color 140ms ease, background-color 140ms ease",
  "&:focus-within": {
    bgcolor: "var(--surface-card)",
    borderColor: "var(--accent-primary)",
  },
};

const paramChipSx = {
  display: "inline-flex",
  alignItems: "center",
  gap: 0.45,
  px: 1,
  py: 0.5,
  borderRadius: "8px",
  border: "1px solid var(--border-hairline)",
  bgcolor: "var(--surface-pill)",
  color: "var(--text-primary)",
  fontSize: "0.73rem",
  fontWeight: 600,
  fontFamily: "var(--font-sans)",
  cursor: "pointer",
  transition: "background-color 120ms ease, border-color 120ms ease",
  "&:hover": { bgcolor: "var(--surface-pill-hover)", borderColor: "var(--border-strong)" },
};

export function TripForm(props: TripFormProps) {
  const originOptions = usePlaceSuggestions(props.origin);
  const destOptions = usePlaceSuggestions(props.destination);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [activePopover, setActivePopover] = useState<"dep" | "weight" | "interval" | null>(null);

  const openPop = (kind: "dep" | "weight" | "interval", el: HTMLElement) => {
    setActivePopover(kind);
    setAnchorEl(el);
  };

  const depLabel = new Date(props.departureLocal).toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  const weightLabel = `${Math.round((Number.isFinite(props.loadWeightLb) ? props.loadWeightLb : 0) / 1000)}k lb`;

  return (
    <Stack spacing={1.25}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={0.85}>
          <LocalShippingRoundedIcon sx={{ fontSize: 17, color: "var(--accent-primary)" }} />
          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.78rem", color: "var(--text-primary)" }}>
            Truck Weather Routing
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          {props.hasRoutes && (
            <Typography
              variant="caption"
              onClick={props.onCancelEdit}
              sx={{ cursor: "pointer", color: "var(--accent-primary)", fontWeight: 600, px: 0.75 }}
            >
              Cancel
            </Typography>
          )}
          <Tooltip title="Hide panel">
            <IconButton size="small" onClick={props.onCollapse} aria-label="Collapse rail">
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack direction="row" alignItems="center" spacing={1}>
        <Stack alignItems="center" spacing={0.5} sx={{ width: 14, flexShrink: 0 }}>
          <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "var(--pin-origin)" }} />
          <Box sx={{ width: 2, height: 22, borderLeft: "2px dotted var(--text-muted)" }} />
          <LocationOnRoundedIcon sx={{ fontSize: 15, color: "var(--pin-dest)" }} />
        </Stack>

        <Stack spacing={0.75} sx={{ flex: 1 }}>
          <Autocomplete
            freeSolo
            size="small"
            options={originOptions}
            value={props.origin}
            inputValue={props.origin}
            onChange={(_, v) => props.onOriginChange(typeof v === "string" ? v : v ?? "")}
            onInputChange={(_, v) => props.onOriginChange(v)}
            renderInput={(params) => (
              <Box ref={params.InputProps.ref} sx={{ ...inputBoxSx, display: "flex", alignItems: "center", pl: 1.25, pr: 0.25, py: 0.35 }}>
                <InputBase inputProps={params.inputProps} placeholder="Origin city or GPS" fullWidth sx={{ fontSize: "0.85rem", fontWeight: 500 }} />
                <Tooltip title="Use my current location">
                  <IconButton size="small" onClick={props.onUseMyLocation} aria-label="Use current location">
                    <MyLocationRoundedIcon sx={{ fontSize: 15, color: "var(--accent-primary)" }} />
                  </IconButton>
                </Tooltip>
              </Box>
            )}
          />
          <Autocomplete
            freeSolo
            size="small"
            options={destOptions}
            value={props.destination}
            inputValue={props.destination}
            onChange={(_, v) => props.onDestinationChange(typeof v === "string" ? v : v ?? "")}
            onInputChange={(_, v) => props.onDestinationChange(v)}
            renderInput={(params) => (
              <Box ref={params.InputProps.ref} sx={{ ...inputBoxSx, px: 1.25, py: 0.45 }}>
                <InputBase inputProps={params.inputProps} placeholder="Destination city" fullWidth sx={{ fontSize: "0.85rem", fontWeight: 500 }} />
              </Box>
            )}
          />
        </Stack>

        <Tooltip title="Swap origin & destination">
          <IconButton
            size="small"
            onClick={props.onSwap}
            aria-label="Swap origin and destination"
            sx={{ bgcolor: "var(--surface-pill)", "&:hover": { bgcolor: "var(--surface-pill-hover)" } }}
          >
            <SwapVertRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
        <Box component="button" type="button" onClick={(e) => openPop("dep", e.currentTarget)} sx={paramChipSx} className="tabular-nums">
          <CalendarTodayRoundedIcon sx={{ fontSize: 12, color: "var(--text-secondary)" }} />
          {depLabel}
          <KeyboardArrowDownRoundedIcon sx={{ fontSize: 14, color: "var(--text-muted)" }} />
        </Box>
        <Box component="button" type="button" onClick={(e) => openPop("weight", e.currentTarget)} sx={paramChipSx} className="tabular-nums">
          <ScaleRoundedIcon sx={{ fontSize: 13, color: "var(--text-secondary)" }} />
          {weightLabel}
          <KeyboardArrowDownRoundedIcon sx={{ fontSize: 14, color: "var(--text-muted)" }} />
        </Box>
        <Box component="button" type="button" onClick={(e) => openPop("interval", e.currentTarget)} sx={paramChipSx} className="tabular-nums">
          <StraightenRoundedIcon sx={{ fontSize: 13, color: "var(--text-secondary)" }} />
          {props.intervalMiles} mi
          <KeyboardArrowDownRoundedIcon sx={{ fontSize: 14, color: "var(--text-muted)" }} />
        </Box>
      </Stack>

      <Button
        variant="contained"
        fullWidth
        disabled={props.loading}
        onClick={props.onSubmit}
        sx={{
          py: 0.9,
          borderRadius: "var(--radius-pill)",
          bgcolor: "var(--accent-primary)",
          color: "var(--accent-primary-contrast)",
          boxShadow: "none",
          "&:hover": { bgcolor: "var(--accent-primary-hover)", boxShadow: "none" },
        }}
      >
        {props.loading ? "Analyzing Routes..." : "Find Safest Route"}
      </Button>

      {props.showPresets && !props.loading && <ScenarioPills onSelectPreset={props.onSelectPreset} />}

      <TripParamPopover
        kind={activePopover}
        anchorEl={anchorEl}
        departureLocal={props.departureLocal}
        loadWeightLb={props.loadWeightLb}
        intervalMiles={props.intervalMiles}
        onClose={() => {
          setAnchorEl(null);
          setActivePopover(null);
        }}
        onDepartureChange={props.onDepartureChange}
        onWeightChange={props.onWeightChange}
        onIntervalChange={props.onIntervalChange}
      />
    </Stack>
  );
}
