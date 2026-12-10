import { Alert, Box, Stack, Typography } from "@mui/material";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import type { AnalyzeResponse, IntervalMiles, ThemeMode } from "../types/routing";
import type { TripPreset } from "../utils/presets";
import { formatDuration } from "../utils/recalculateRisk";
import { RouteCard } from "./RouteCard";
import { RouteSkeletons } from "./RouteSkeletons";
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
  collapsed: boolean;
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
  onSetCollapsed: (collapsed: boolean) => void;
  onSwap: () => void;
  onUseMyLocation: () => void;
  onSubmit: () => void;
  onSelectPreset: (preset: TripPreset) => void;
  onSelectRoute: (id: string) => void;
  onHoverRoute: (id: string | null) => void;
}

export function LeftCommandRail(props: LeftCommandRailProps) {
  const activeRoute =
    props.analysis?.routes.find((r) => r.id === props.selectedRouteId) ?? props.analysis?.routes[0];

  if (props.collapsed) {
    return (
      <Box
        component="button"
        type="button"
        onClick={() => props.onSetCollapsed(false)}
        className="floating-pill"
        aria-label="Show routes panel"
        sx={{
          position: "fixed",
          top: { xs: "auto", md: "var(--space-4)" },
          bottom: { xs: "10px", md: "auto" },
          left: { xs: "8px", md: "var(--space-4)" },
          right: { xs: "8px", md: "auto" },
          zIndex: "var(--z-panel)",
          px: 2,
          py: 1.1,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.25,
          color: "var(--text-primary)",
          fontFamily: "var(--font-sans)",
        }}
      >
        {activeRoute && props.analysis ? (
          <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
            <Typography variant="caption" className="tabular-nums" sx={{ fontWeight: 800, color: "var(--accent-primary)", whiteSpace: "nowrap" }}>
              {formatDuration(activeRoute.duration_seconds)} • {activeRoute.summary.max_risk_level}
            </Typography>
            <Typography variant="caption" noWrap sx={{ fontWeight: 600, color: "var(--text-secondary)" }}>
              {props.origin.split(",")[0]} → {props.destination.split(",")[0]}
            </Typography>
          </Stack>
        ) : (
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            Search truck route
          </Typography>
        )}
        <Stack direction="row" alignItems="center" spacing={0.25} flexShrink={0}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "var(--accent-primary)" }}>
            Routes
          </Typography>
          <Box sx={{ display: { xs: "inline-flex", md: "none" } }}>
            <ExpandLessRoundedIcon sx={{ fontSize: 18, color: "var(--accent-primary)" }} />
          </Box>
          <Box sx={{ display: { xs: "none", md: "inline-flex" } }}>
            <ChevronRightRoundedIcon sx={{ fontSize: 18, color: "var(--accent-primary)" }} />
          </Box>
        </Stack>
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
        width: { xs: "auto", md: 376 },
        maxHeight: { xs: "46dvh", md: "calc(100dvh - 104px)" },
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
          onCollapse={() => props.onSetCollapsed(true)}
          onWeightChange={props.onWeightChange}
        />
      ) : (
        <Box
          className="rail-scroll"
          sx={{
            p: { xs: 1.75, md: 2.25 },
            borderBottom: props.analysis || props.loading ? "1px solid var(--border-hairline)" : "none",
            overflowY: props.analysis ? "visible" : "auto",
            maxHeight: props.analysis ? "none" : "100%",
          }}
        >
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
            onCollapse={() => props.onSetCollapsed(true)}
            onCancelEdit={() => props.onSetEditingTrip(false)}
            onSubmit={props.onSubmit}
            onSelectPreset={props.onSelectPreset}
          />
        </Box>
      )}

      {(props.loading || props.analysis) && (
        <Box className="rail-scroll" sx={{ overflowY: "auto", flex: 1 }}>
          {props.loading && <RouteSkeletons slowLoading={props.slowLoading} />}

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
