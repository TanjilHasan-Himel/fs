import { useMemo } from "react";
import { Alert, CssBaseline, Snackbar, ThemeProvider } from "@mui/material";
import { CheckpointInspector } from "./components/CheckpointInspector";
import { ForecastSlider } from "./components/ForecastSlider";
import { LeftCommandRail } from "./components/LeftCommandRail";
import { MapLayerSwitcher } from "./components/MapLayerSwitcher";
import { MapView } from "./components/MapView";
import { WeatherLayerRail } from "./components/WeatherLayerRail";
import { useRouteAnalysis } from "./hooks/useRouteAnalysis";
import { buildMuiTheme } from "./theme/muiTheme";
import { interpolateTruckAtHour } from "./utils/mapGeometry";

export default function App() {
  const state = useRouteAnalysis();
  const muiTheme = useMemo(() => buildMuiTheme(state.themeMode), [state.themeMode]);

  const activeRoute =
    state.analysis?.routes.find((r) => r.id === state.selectedRouteId) ?? state.analysis?.routes[0];
  const truckAtHour = interpolateTruckAtHour(activeRoute, state.sliderHour);
  const truckLabel =
    truckAtHour && activeRoute
      ? `Mi ${Math.round(truckAtHour.mileMarker)}/${Math.round(activeRoute.distance_miles)}`
      : undefined;

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />

      <MapView
        themeMode={state.themeMode}
        basemap={state.basemap}
        analysis={state.analysis}
        selectedRouteId={state.selectedRouteId}
        hoveredRouteId={state.hoveredRouteId}
        sliderHour={state.sliderHour}
        heatmapMetric={state.heatmapMetric}
        loadWeightLb={state.loadWeightLb}
        fitVersion={state.fitVersion}
        userCoord={state.userCoord}
        onSelectRoute={state.setSelectedRouteId}
        onSelectCheckpoint={state.selectCheckpoint}
        onFitAll={state.triggerFitAll}
        onLocateMe={() => state.locateUser(false)}
      />

      <LeftCommandRail
        themeMode={state.themeMode}
        origin={state.origin}
        destination={state.destination}
        departureLocal={state.departureLocal}
        loadWeightLb={state.loadWeightLb}
        intervalMiles={state.intervalMiles}
        isEditingTrip={state.isEditingTrip}
        collapsed={state.isRailCollapsed}
        loading={state.loading}
        slowLoading={state.slowLoading}
        analysis={state.analysis}
        selectedRouteId={state.selectedRouteId}
        onOriginChange={state.setOrigin}
        onDestinationChange={state.setDestination}
        onDepartureChange={state.setDepartureLocal}
        onWeightChange={state.setLoadWeightLb}
        onIntervalChange={state.setIntervalMiles}
        onSetEditingTrip={state.setIsEditingTrip}
        onSetCollapsed={state.setIsRailCollapsed}
        onSwap={state.swapLocations}
        onUseMyLocation={() => state.locateUser(true)}
        onSubmit={() => void state.runAnalysis()}
        onSelectPreset={state.applyPreset}
        onSelectRoute={state.setSelectedRouteId}
        onHoverRoute={state.setHoveredRouteId}
      />

      <WeatherLayerRail metric={state.heatmapMetric} onMetricChange={state.setHeatmapMetric} />

      <MapLayerSwitcher basemap={state.basemap} onChangeBasemap={state.changeBasemap} />

      {state.analysis && (
        <ForecastSlider
          grid={state.analysis.heatmap_grid}
          sliderHour={state.sliderHour}
          metric={state.heatmapMetric}
          isPlaying={state.isPlaying}
          railCollapsed={state.isRailCollapsed}
          truckMileLabel={truckLabel}
          onSliderChange={state.setSliderHour}
          onTogglePlay={state.togglePlay}
        />
      )}

      {state.selectedCheckpoint && (
        <CheckpointInspector
          checkpoint={state.selectedCheckpoint}
          themeMode={state.themeMode}
          onClose={state.clearCheckpoint}
        />
      )}

      <Snackbar
        open={Boolean(state.error)}
        autoHideDuration={6000}
        onClose={state.clearError}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity="error" onClose={state.clearError} variant="filled">
          {state.error}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
}
