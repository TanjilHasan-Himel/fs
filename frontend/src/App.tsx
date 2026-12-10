import { useMemo } from "react";
import { Alert, CssBaseline, Snackbar, ThemeProvider } from "@mui/material";
import { CheckpointInspector } from "./components/CheckpointInspector";
import { ForecastSlider } from "./components/ForecastSlider";
import { LeftCommandRail } from "./components/LeftCommandRail";
import { MapView } from "./components/MapView";
import { RiskLegend } from "./components/RiskLegend";
import { useRouteAnalysis } from "./hooks/useRouteAnalysis";
import { buildMuiTheme } from "./theme/muiTheme";

export default function App() {
  const state = useRouteAnalysis();
  const muiTheme = useMemo(() => buildMuiTheme(state.themeMode), [state.themeMode]);

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />

      <MapView
        themeMode={state.themeMode}
        analysis={state.analysis}
        selectedRouteId={state.selectedRouteId}
        hoveredRouteId={state.hoveredRouteId}
        sliderHour={state.sliderHour}
        heatmapMetric={state.heatmapMetric}
        loadWeightLb={state.loadWeightLb}
        fitVersion={state.fitVersion}
        onSelectRoute={state.setSelectedRouteId}
        onSelectCheckpoint={state.selectCheckpoint}
        onFitAll={state.triggerFitAll}
        onToggleTheme={state.toggleTheme}
      />

      <LeftCommandRail
        themeMode={state.themeMode}
        origin={state.origin}
        destination={state.destination}
        departureLocal={state.departureLocal}
        loadWeightLb={state.loadWeightLb}
        intervalMiles={state.intervalMiles}
        isEditingTrip={state.isEditingTrip}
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
        onSwap={state.swapLocations}
        onSubmit={() => void state.runAnalysis()}
        onSelectPreset={state.applyPreset}
        onSelectRoute={state.setSelectedRouteId}
        onHoverRoute={state.setHoveredRouteId}
      />

      <RiskLegend themeMode={state.themeMode} />

      {state.analysis && (
        <ForecastSlider
          baseTimeUtc={state.analysis.heatmap_grid.base_time_utc}
          hoursCount={state.analysis.heatmap_grid.hours_count}
          sliderHour={state.sliderHour}
          metric={state.heatmapMetric}
          isPlaying={state.isPlaying}
          onSliderChange={state.setSliderHour}
          onMetricChange={state.setHeatmapMetric}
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
