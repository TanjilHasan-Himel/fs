import { useState } from "react";
import { Alert, Box, IconButton, Skeleton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import type { AnalyzeResponse, IntervalMiles, ThemeMode } from "../types/routing";
import type { TripPreset } from "../utils/presets";
import { RouteCard } from "./RouteCard";
import { TripForm } from "./TripForm";
import { TripSummaryHeader } from "./TripSummaryHeader";

interface LeftCommandRailProps {
  themeMode: ThemeMode;
  origin: string;
  destination: string;
  departureLocal: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  isEditingTrip: boolean;
  loading: boolean;
  slowLoading: boolean;
  analysis: AnalyzeResponse | null;
  selectedRouteId: string | null;
  onOriginChange: (val: string) => void;
  onDestinationChange: (val: string) => void;
  onDepartureChange: (val: string) => void;
  onWeightChange: (val: number) => void;
  onIntervalChange: (val: IntervalMiles) => void;
  onSetEditingTrip: (editing: boolean) => void;
  onSwap: () => void;
  onUseMyLocation: () => void;
  onSubmit: () => void;
  onSelectPreset: (preset: TripPreset) => void;
  onSelectRoute: (id: string) => void;
  onHoverRoute: (id: string | null) => void;
}

export function LeftCommandRail(props: LeftCommandRailProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <Box
        className="floating-pill"
        sx={{ position: "fixed", top: "var(--space-4)", left: "var(--space-4)", zIndex: "var(--z-panel)", p: 0.5 }}
      >
        <Tooltip title="Expand route panel">
          <IconButton onClick={() => setCollapsed(false)} size="small" aria-label="Expand rail">
            <ChevronRightRoundedIcon />
          </IconButton>
        </Tooltip>
      </Box>
    );
  }

  const showCompactHeader = Boolean(props.analysis && !props.isEditingTrip && !props.loading);

  return (
    <Box
      className="floating-card"
      sx={{
        position: "fixed",
        top: { xs: "auto", md: "var(--space-4)" },
        bottom: { xs: "var(--space-2)", md: "auto" },
        left: { xs: "var(--space-2)", md: "var(--space-4)" },
        right: { xs: "var(--space-2)", md: "auto" },
        width: { xs: "auto", md: 368 },
        maxHeight: { xs: "45vh", md: "calc(100vh - 32px)" },
        zIndex: "var(--z-panel)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {showCompactHeader ? (
        <TripSummaryHeader
          origin={props.origin}
          destination={props.destination}
          loadWeightLb={props.loadWeightLb}
          intervalMiles={props.intervalMiles}
          onEdit={() => props.onSetEditingTrip(true)}
          onCollapse={() => setCollapsed(true)}
          onWeightChange={props.onWeightChange}
        />
      ) : (
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ px: 2, pt: 1.5, pb: 0.75 }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <LocalShippingRoundedIcon sx={{ fontSize: 19, color: "var(--accent-primary)" }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Spotter Route
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5}>
            {props.analysis && (
              <Typography
                variant="caption"
                onClick={() => props.onSetEditingTrip(false)}
                sx={{ cursor: "pointer", color: "var(--accent-primary)", fontWeight: 600, px: 1, py: 0.5 }}
              >
                Done
              </Typography>
            )}
            <IconButton onClick={() => setCollapsed(true)} size="small" aria-label="Collapse rail">
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      )}

      <Box className="rail-scroll" sx={{ px: 2, pb: 2, pt: showCompactHeader ? 1.5 : 1, overflowY: "auto", flex: 1 }}>
        {!showCompactHeader && (
          <Box mb={props.analysis || props.loading ? 1.75 : 0}>
            <TripForm
              origin={props.origin}
              destination={props.destination}
              departureLocal={props.departureLocal}
              loadWeightLb={props.loadWeightLb}
              intervalMiles={props.intervalMiles}
              loading={props.loading}
              showPresets={!props.analysis}
              onOriginChange={props.onOriginChange}
              onDestinationChange={props.onDestinationChange}
              onDepartureChange={props.onDepartureChange}
              onWeightChange={props.onWeightChange}
              onIntervalChange={props.onIntervalChange}
              onSwap={props.onSwap}
              onUseMyLocation={props.onUseMyLocation}
              onSubmit={props.onSubmit}
              onSelectPreset={props.onSelectPreset}
            />
          </Box>
        )}

        {props.loading && (
          <Stack spacing={1}>
            {props.slowLoading && (
              <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center", fontWeight: 500 }}>
                Waking up routing engine...
              </Typography>
            )}
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} variant="rounded" height={76} sx={{ borderRadius: 2 }} />
            ))}
          </Stack>
        )}

        {!props.loading && props.analysis && (
          <Stack spacing={1}>
            {props.analysis.all_routes_hazardous && (
              <Alert severity="error" sx={{ py: 0.4, fontSize: "0.74rem", borderRadius: 2 }}>
                All 3 routes contain No Travel segments. Delay departure if possible.
              </Alert>
            )}
            {props.analysis.routes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                selected={route.id === props.selectedRouteId}
                themeMode={props.themeMode}
                onSelect={() => props.onSelectRoute(route.id)}
                onHover={(h) => props.onHoverRoute(h ? route.id : null)}
              />
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
}
