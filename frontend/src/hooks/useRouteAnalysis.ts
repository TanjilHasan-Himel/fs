import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyzeRoutes } from "../api/routingApi";
import type {
  AnalyzeResponse,
  Checkpoint,
  HeatmapMetric,
  IntervalMiles,
  MapBasemap,
  ThemeMode,
} from "../types/routing";
import type { TripPreset } from "../utils/presets";
import { recalculateAnalysisForWeight } from "../utils/recalculateRisk";

function defaultDepartureLocal(): string {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:00`;
}

if (typeof document !== "undefined") {
  document.documentElement.setAttribute("data-theme", "light");
}

export function useRouteAnalysis() {
  const [basemap, setBasemap] = useState<MapBasemap>("liberty");
  const themeMode: ThemeMode = basemap === "dark" ? "dark" : "light";
  const [origin, setOrigin] = useState("Denver, CO");
  const [destination, setDestination] = useState("Chicago, IL");
  const [departureLocal, setDepartureLocal] = useState(defaultDepartureLocal);
  const [loadWeightLb, setLoadWeightLb] = useState<number>(42000);
  const [intervalMiles, setIntervalMiles] = useState<IntervalMiles>(25);
  const [isEditingTrip, setIsEditingTrip] = useState<boolean>(true);
  const [isRailCollapsed, setIsRailCollapsed] = useState<boolean>(false);

  const [rawAnalysis, setRawAnalysis] = useState<AnalyzeResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const [selectedCheckpointRef, setSelectedCheckpointRef] = useState<{
    routeId: string;
    index: number;
  } | null>(null);

  const [sliderHour, setSliderHour] = useState<number>(0);
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>("combined");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [fitVersion, setFitVersion] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [slowLoading, setSlowLoading] = useState<boolean>(false);
  const [userCoord, setUserCoord] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!loading) {
      setSlowLoading(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowLoading(true), 3000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const changeBasemap = useCallback((next: MapBasemap) => {
    const nextTheme: ThemeMode = next === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", nextTheme);
    setBasemap(next);
  }, []);

  useEffect(() => {
    if (!isPlaying || !rawAnalysis) return;
    const maxH = rawAnalysis.heatmap_grid.hours_count - 1;
    const timer = window.setInterval(() => {
      setSliderHour((prev) => (prev >= maxH ? 0 : prev + 1));
    }, 240);
    return () => window.clearInterval(timer);
  }, [isPlaying, rawAnalysis]);

  const analysis = useMemo(() => {
    if (!rawAnalysis) return null;
    const safeWeight = Number.isFinite(loadWeightLb) ? loadWeightLb : 0;
    return recalculateAnalysisForWeight(rawAnalysis, safeWeight);
  }, [rawAnalysis, loadWeightLb]);

  const selectedCheckpoint: Checkpoint | null = useMemo(() => {
    if (!analysis || !selectedCheckpointRef) return null;
    const route = analysis.routes.find((r) => r.id === selectedCheckpointRef.routeId);
    const cp = route?.checkpoints.find((c) => c.index === selectedCheckpointRef.index);
    return cp && route ? { ...cp, routeId: route.id, routeName: route.name } : null;
  }, [analysis, selectedCheckpointRef]);

  const runAnalysis = useCallback(
    async (overrides?: Partial<TripPreset>) => {
      const targetOrigin = (overrides?.origin ?? origin).trim();
      const targetDest = (overrides?.destination ?? destination).trim();
      const targetWeight = overrides?.loadWeightLb ?? loadWeightLb;
      const targetInterval = overrides?.intervalMiles ?? intervalMiles;
      const depDate = new Date(departureLocal);

      if (!targetOrigin || !targetDest) {
        setError("Please enter both origin and destination.");
        return;
      }
      if (!departureLocal || Number.isNaN(depDate.getTime())) {
        setError("Please select a valid departure date and time.");
        return;
      }
      if (targetWeight < 0 || targetWeight > 200000 || Number.isNaN(targetWeight)) {
        setError("Load weight must be between 0 and 200,000 lb.");
        return;
      }

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setLoading(true);
      setError(null);
      setIsPlaying(false);
      setSelectedCheckpointRef(null);

      try {
        const data = await analyzeRoutes(
          {
            origin: targetOrigin,
            destination: targetDest,
            departure_time: depDate.toISOString(),
            load_weight_lb: targetWeight,
            interval_miles: targetInterval,
          },
          ctrl.signal
        );
        setRawAnalysis(data);
        setSelectedRouteId(data.routes[0]?.id ?? null);
        setSliderHour(0);
        setIsEditingTrip(false);
        setIsRailCollapsed(false);
        setFitVersion((v) => v + 1);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message || "Failed to analyze routes.");
        }
      } finally {
        if (abortRef.current === ctrl) setLoading(false);
      }
    },
    [origin, destination, departureLocal, loadWeightLb, intervalMiles]
  );

  const applyPreset = useCallback(
    (preset: TripPreset) => {
      setOrigin(preset.origin);
      setDestination(preset.destination);
      setLoadWeightLb(preset.loadWeightLb);
      setIntervalMiles(preset.intervalMiles);
      void runAnalysis(preset);
    },
    [runAnalysis]
  );

  const swapLocations = useCallback(() => {
    setOrigin(destination);
    setDestination(origin);
  }, [origin, destination]);

  const selectCheckpoint = useCallback((routeId: string, index: number) => {
    setSelectedCheckpointRef({ routeId, index });
  }, []);

  const locateUser = useCallback((setAsOrigin: boolean) => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setUserCoord([lon, lat]);
        if (setAsOrigin) setOrigin(`My Location (${lat}, ${lon})`);
      },
      () => setError("Location permission denied or unavailable."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  return {
    themeMode,
    basemap,
    changeBasemap,
    origin,
    setOrigin,
    destination,
    setDestination,
    departureLocal,
    setDepartureLocal,
    loadWeightLb,
    setLoadWeightLb,
    intervalMiles,
    setIntervalMiles,
    isEditingTrip,
    setIsEditingTrip,
    isRailCollapsed,
    setIsRailCollapsed,
    analysis,
    selectedRouteId,
    setSelectedRouteId,
    hoveredRouteId,
    setHoveredRouteId,
    selectedCheckpoint,
    selectCheckpoint,
    clearCheckpoint: () => setSelectedCheckpointRef(null),
    sliderHour,
    setSliderHour,
    heatmapMetric,
    setHeatmapMetric,
    isPlaying,
    togglePlay: () => setIsPlaying((p) => !p),
    fitVersion,
    triggerFitAll: () => setFitVersion((v) => v + 1),
    loading,
    slowLoading,
    userCoord,
    locateUser,
    error,
    clearError: () => setError(null),
    runAnalysis,
    applyPreset,
    swapLocations,
  };
}
