import { useState } from "react";
import { Alert, Box, Divider, IconButton, Skeleton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import type { AnalyzeResponse, IntervalMiles, ThemeMode } from "../types/routing";
import type { TripPreset } from "../utils/presets";
import { RailHeader } from "./RailHeader";
import { RouteCard } from "./RouteCard";
import { TripForm } from "./TripForm";

interface LeftCommandRailProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  origin: string;
  destination: string;
  departureLocal: string;
  loadWeightLb: number;
  intervalMiles: IntervalMiles;
  loading: boolean;
  slowLoading: boolean;
  analysis: AnalyzeResponse | null;
  selectedRouteId: string | null;
  onOriginChange: (val: string) => void;
  onDestinationChange: (val: string) => void;
  onDepartureChange: (val: string) => void;
  onWeightChange: (val: number) => void;
  onIntervalChange: (val: IntervalMiles) => void;
  onSwap: () => void;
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
        className="glass-panel"
        sx={{
          position: "fixed",
          top: "var(--space-4)",
          left: "var(--space-4)",
          zIndex: "var(--z-panel)",
          p: 0.75,
        }}
      >
        <Tooltip title="Expand Dispatch Rail">
          <IconButton onClick={() => setCollapsed(false)} size="small" aria-label="Expand rail">
            <ChevronRightRoundedIcon />
          </IconButton>
        </Tooltip>
      </Box>
    );
  }

  return (
    <Box
      className="glass-panel"
      sx={{
        position: "fixed",
        top: { xs: "auto", md: "var(--space-4)" },
        bottom: { xs: "var(--space-2)", md: "var(--space-4)" },
        left: { xs: "var(--space-2)", md: "var(--space-4)" },
        right: { xs: "var(--space-2)", md: "auto" },
        width: { xs: "auto", md: 380 },
        maxHeight: { xs: "45vh", md: "calc(100vh - 32px)" },
        zIndex: "var(--z-panel)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <RailHeader
        themeMode={props.themeMode}
        onToggleTheme={props.onToggleTheme}
        onCollapse={() => setCollapsed(true)}
      />

      <Box className="rail-scroll" sx={{ p: 2, overflowY: "auto", flex: 1 }}>
        <TripForm
          origin={props.origin}
          destination={props.destination}
          departureLocal={props.departureLocal}
          loadWeightLb={props.loadWeightLb}
          intervalMiles={props.intervalMiles}
          loading={props.loading}
          onOriginChange={props.onOriginChange}
          onDestinationChange={props.onDestinationChange}
          onDepartureChange={props.onDepartureChange}
          onWeightChange={props.onWeightChange}
          onIntervalChange={props.onIntervalChange}
          onSwap={props.onSwap}
          onSubmit={props.onSubmit}
          onSelectPreset={props.onSelectPreset}
        />

        <Divider sx={{ my: 2 }} />

        {props.loading && (
          <Stack spacing={1.25}>
            {props.slowLoading && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ textAlign: "center", fontWeight: 500 }}
              >
                Waking up routing engine...
              </Typography>
            )}
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} variant="rounded" height={88} sx={{ borderRadius: 2 }} />
            ))}
          </Stack>
        )}

        {!props.loading && !props.analysis && (
          <Box
            sx={{
              p: 2,
              borderRadius: "var(--radius-md)",
              border: "1px dashed var(--border-strong)",
              textAlign: "center",
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Select a scenario or enter a corridor
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Compare 3 routes with ETA-matched forecasts, load overrides, and a 48h heatmap.
            </Typography>
          </Box>
        )}

        {!props.loading && props.analysis && (
          <Stack spacing={1.25}>
            {props.analysis.all_routes_hazardous && (
              <Alert severity="error" sx={{ py: 0.5, fontSize: "0.75rem" }}>
                All 3 routes contain No Travel segments. Delay departure if possible.
              </Alert>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Route Comparison ({props.analysis.routes.length} options)
            </Typography>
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
