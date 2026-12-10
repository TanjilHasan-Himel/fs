import { useState } from "react";
import { Alert, Box, IconButton, Skeleton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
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
        <Tooltip title="Show routes">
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
        width: { xs: "auto", md: 352 },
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
        <Box sx={{ p: 1.75, borderBottom: props.analysis || props.loading ? "1px solid var(--border-hairline)" : "none" }}>
          <TripForm
            origin={props.origin}
            destination={props.destination}
            departureLocal={props.departureLocal}
            loadWeightLb={props.loadWeightLb}
            intervalMiles={props.intervalMiles}
            loading={props.loading}
            showPresets={!props.analysis}
            hasRoutes={Boolean(props.analysis)}
            onOriginChange={props.onOriginChange}
            onDestinationChange={props.onDestinationChange}
            onDepartureChange={props.onDepartureChange}
            onWeightChange={props.onWeightChange}
            onIntervalChange={props.onIntervalChange}
            onSwap={props.onSwap}
            onUseMyLocation={props.onUseMyLocation}
            onCollapse={() => setCollapsed(true)}
            onCancelEdit={() => props.onSetEditingTrip(false)}
            onSubmit={props.onSubmit}
            onSelectPreset={props.onSelectPreset}
          />
        </Box>
      )}

      {(props.loading || props.analysis) && (
        <Box className="rail-scroll" sx={{ overflowY: "auto", flex: 1 }}>
          {props.loading && (
            <Stack spacing={1} sx={{ p: 2 }}>
              {props.slowLoading && (
                <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center", fontWeight: 500 }}>
                  Waking up routing engine...
                </Typography>
              )}
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} variant="rounded" height={64} sx={{ borderRadius: 2 }} />
              ))}
            </Stack>
          )}

          {!props.loading && props.analysis && (
            <Box>
              {props.analysis.all_routes_hazardous && (
                <Alert severity="error" sx={{ m: 1.5, py: 0.4, fontSize: "0.74rem", borderRadius: 2 }}>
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
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
