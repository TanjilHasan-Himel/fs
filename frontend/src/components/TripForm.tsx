import { useState } from "react";
import { Autocomplete, Box, Button, IconButton, InputBase, Stack, Tooltip, Typography } from "@mui/material";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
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
      <Stack direction="row" alignItems="flex-start" spacing={1}>
        <Stack alignItems="center" spacing={0.5} sx={{ width: 14, pt: 1.35, flexShrink: 0 }}>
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
              <Box
                ref={params.InputProps.ref}
                sx={{ display: "flex", alignItems: "center", bgcolor: "var(--surface-pill)", borderRadius: "8px", pl: 1.25, pr: 0.25, py: 0.3 }}
              >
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
              <Box ref={params.InputProps.ref} sx={{ bgcolor: "var(--surface-pill)", borderRadius: "8px", px: 1.25, py: 0.45 }}>
                <InputBase inputProps={params.inputProps} placeholder="Destination city" fullWidth sx={{ fontSize: "0.85rem", fontWeight: 500 }} />
              </Box>
            )}
          />
        </Stack>

        <Stack spacing={0.5} alignItems="center">
          <Tooltip title="Hide panel">
            <IconButton size="small" onClick={props.onCollapse} aria-label="Collapse rail">
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Swap origin & destination">
            <IconButton size="small" onClick={props.onSwap} aria-label="Swap origin and destination">
              <SwapVertRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
          <Box
            component="button"
            type="button"
            onClick={(e) => openPop("dep", e.currentTarget)}
            sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, border: 0, bgcolor: "transparent", cursor: "pointer", color: "inherit", p: 0, fontWeight: 600, "&:hover": { color: "var(--accent-primary)" } }}
          >
            <CalendarTodayRoundedIcon sx={{ fontSize: 13 }} />
            {depLabel}
          </Box>
          <span>·</span>
          <Box
            component="button"
            type="button"
            onClick={(e) => openPop("weight", e.currentTarget)}
            className="tabular-nums"
            sx={{ border: 0, bgcolor: "transparent", cursor: "pointer", color: "inherit", p: 0, fontWeight: 600, "&:hover": { color: "var(--accent-primary)" } }}
          >
            {weightLabel}
          </Box>
          <span>·</span>
          <Box
            component="button"
            type="button"
            onClick={(e) => openPop("interval", e.currentTarget)}
            className="tabular-nums"
            sx={{ border: 0, bgcolor: "transparent", cursor: "pointer", color: "inherit", p: 0, fontWeight: 600, "&:hover": { color: "var(--accent-primary)" } }}
          >
            {props.intervalMiles} mi
          </Box>
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center">
          {props.hasRoutes && (
            <Typography
              variant="caption"
              onClick={props.onCancelEdit}
              sx={{ cursor: "pointer", color: "var(--text-secondary)", fontWeight: 600 }}
            >
              Cancel
            </Typography>
          )}
          <Button
            variant="contained"
            size="small"
            disabled={props.loading}
            onClick={props.onSubmit}
            sx={{
              px: 2,
              py: 0.65,
              borderRadius: "var(--radius-pill)",
              bgcolor: "var(--accent-primary)",
              color: "var(--accent-primary-contrast)",
              boxShadow: "none",
              "&:hover": { bgcolor: "var(--accent-primary-hover)", boxShadow: "none" },
            }}
          >
            {props.loading ? "Routing..." : "Route"}
          </Button>
        </Stack>
      </Stack>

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
