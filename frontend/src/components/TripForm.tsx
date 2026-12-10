import { useState } from "react";
import { Autocomplete, Box, Button, Chip, IconButton, InputBase, Stack, Tooltip } from "@mui/material";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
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
  onOriginChange: (val: string) => void;
  onDestinationChange: (val: string) => void;
  onDepartureChange: (val: string) => void;
  onWeightChange: (val: number) => void;
  onIntervalChange: (val: IntervalMiles) => void;
  onSwap: () => void;
  onUseMyLocation: () => void;
  onSubmit: () => void;
  onSelectPreset: (preset: TripPreset) => void;
}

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
    <Stack spacing={1.5}>
      <Stack direction="row" alignItems="center" spacing={1.25}>
        <Stack alignItems="center" spacing={0.5} sx={{ width: 16, flexShrink: 0 }}>
          <Box
            sx={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: "var(--pin-origin)",
              boxShadow: "0 0 0 3px var(--accent-soft)",
            }}
          />
          <Box sx={{ width: 2, height: 22, borderLeft: "2px dotted var(--text-muted)" }} />
          <LocationOnRoundedIcon sx={{ fontSize: 16, color: "var(--pin-dest)" }} />
        </Stack>

        <Stack spacing={0.85} sx={{ flex: 1 }}>
          <Autocomplete
            freeSolo
            size="small"
            options={originOptions}
            value={props.origin}
            inputValue={props.origin}
            onChange={(_, v) => props.onOriginChange(typeof v === "string" ? v : v ?? "")}
            onInputChange={(_, v) => props.onOriginChange(v)}
            renderInput={(params) => (
              <Box
                ref={params.InputProps.ref}
                sx={{ display: "flex", alignItems: "center", bgcolor: "var(--surface-pill)", borderRadius: "10px", pl: 1.5, pr: 0.5, py: 0.4 }}
              >
                <InputBase inputProps={params.inputProps} placeholder="Choose starting point" fullWidth sx={{ fontSize: "0.875rem", fontWeight: 500 }} />
                <Tooltip title="Use my current location">
                  <IconButton size="small" onClick={props.onUseMyLocation} aria-label="Use current location">
                    <MyLocationRoundedIcon sx={{ fontSize: 16, color: "var(--accent-primary)" }} />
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
              <Box ref={params.InputProps.ref} sx={{ bgcolor: "var(--surface-pill)", borderRadius: "10px", px: 1.5, py: 0.5 }}>
                <InputBase inputProps={params.inputProps} placeholder="Choose destination" fullWidth sx={{ fontSize: "0.875rem", fontWeight: 500 }} />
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

      <Stack direction="row" spacing={0.75} flexWrap="wrap">
        <Chip
          icon={<CalendarTodayRoundedIcon sx={{ fontSize: "13px !important" }} />}
          label={depLabel}
          size="small"
          onClick={(e) => openPop("dep", e.currentTarget)}
          sx={{ bgcolor: "var(--surface-pill)", "&:hover": { bgcolor: "var(--surface-pill-hover)" } }}
        />
        <Chip
          icon={<ScaleRoundedIcon sx={{ fontSize: "14px !important" }} />}
          label={weightLabel}
          size="small"
          onClick={(e) => openPop("weight", e.currentTarget)}
          sx={{ bgcolor: "var(--surface-pill)", "&:hover": { bgcolor: "var(--surface-pill-hover)" } }}
        />
        <Chip
          icon={<StraightenRoundedIcon sx={{ fontSize: "14px !important" }} />}
          label={`${props.intervalMiles} mi`}
          size="small"
          onClick={(e) => openPop("interval", e.currentTarget)}
          sx={{ bgcolor: "var(--surface-pill)", "&:hover": { bgcolor: "var(--surface-pill-hover)" } }}
        />
      </Stack>

      <Button
        variant="contained"
        fullWidth
        disabled={props.loading}
        onClick={props.onSubmit}
        sx={{
          py: 1,
          borderRadius: "var(--radius-pill)",
          bgcolor: "var(--accent-primary)",
          color: "var(--accent-primary-contrast)",
          boxShadow: "none",
          "&:hover": { bgcolor: "var(--accent-primary-hover)", boxShadow: "none" },
        }}
      >
        {props.loading ? "Finding safest route..." : "Get Truck Routes"}
      </Button>

      {props.showPresets && <ScenarioPills onSelectPreset={props.onSelectPreset} />}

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
