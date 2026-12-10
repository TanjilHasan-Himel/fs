import { RISK_SCORE } from "../theme/riskPalette";
import type {
  HeatmapGrid,
  HeatmapMetric,
  RiskLevel,
  RouteOption,
} from "../types/routing";
import { classifyCheckpointClient } from "./recalculateRisk";

export function buildSegmentedRouteGeoJson(
  routes: RouteOption[],
  selectedRouteId: string | null,
  hoveredRouteId: string | null,
  palette: Record<RiskLevel, { color: string }>
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];

  for (const route of routes) {
    const isSelected = route.id === selectedRouteId;
    const isHovered = route.id === hoveredRouteId;
    const width = isSelected ? 6 : isHovered ? 5 : 3;
    const opacity = isSelected || isHovered ? 0.96 : 0.36;
    const coords = route.coordinates;
    const cps = route.checkpoints;

    if (coords.length < 2 || cps.length < 2) continue;

    // Partition polyline vertices cleanly across checkpoints by proportion
    const totalCoords = coords.length;
    for (let i = 0; i < cps.length - 1; i++) {
      const startFrac = cps[i].mile_marker / (route.distance_miles || 1);
      const endFrac = cps[i + 1].mile_marker / (route.distance_miles || 1);
      const startIdx = Math.max(0, Math.floor(startFrac * (totalCoords - 1)));
      const endIdx = Math.min(totalCoords - 1, Math.ceil(endFrac * (totalCoords - 1)));
      const slice = coords.slice(startIdx, Math.max(startIdx + 2, endIdx + 1));
      if (slice.length < 2) continue;

      const segRisk =
        RISK_SCORE[cps[i].risk_level] >= RISK_SCORE[cps[i + 1].risk_level]
          ? cps[i].risk_level
          : cps[i + 1].risk_level;

      features.push({
        type: "Feature",
        properties: {
          routeId: route.id,
          color: palette[segRisk].color,
          width,
          opacity,
          isSelected,
        },
        geometry: { type: "LineString", coordinates: slice },
      });
    }
  }

  // Draw non-selected routes underneath selected route
  features.sort((a, b) => Number(a.properties?.isSelected) - Number(b.properties?.isSelected));
  return { type: "FeatureCollection", features };
}

export function buildCheckpointsGeoJson(
  routes: RouteOption[],
  selectedRouteId: string | null,
  palette: Record<RiskLevel, { color: string }>
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const activeRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0];
  if (!activeRoute) return { type: "FeatureCollection", features: [] };

  const features: GeoJSON.Feature<GeoJSON.Point>[] = activeRoute.checkpoints.map((cp) => ({
    type: "Feature",
    properties: {
      routeId: activeRoute.id,
      routeName: activeRoute.name,
      index: cp.index,
      color: palette[cp.risk_level].color,
      riskLevel: cp.risk_level,
      mileMarker: cp.mile_marker,
    },
    geometry: { type: "Point", coordinates: [cp.lon, cp.lat] },
  }));

  return { type: "FeatureCollection", features };
}

export function buildHeatmapGeoJson(
  grid: HeatmapGrid | undefined,
  hourOffset: number,
  metric: HeatmapMetric,
  loadWeightLb: number
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  if (!grid || grid.points.length === 0) {
    return { type: "FeatureCollection", features: [] };
  }

  const h = Math.max(0, Math.min(grid.hours_count - 1, Math.round(hourOffset)));
  const features: GeoJSON.Feature<GeoJSON.Point>[] = grid.points.map((pt) => {
    const w = pt.wind[h] ?? 0;
    const r = pt.rain[h] ?? 0;
    const s = pt.snow[h] ?? 0;

    let intensity = 0;
    if (metric === "wind") {
      intensity = Math.min(1, w / 60);
    } else if (metric === "rain") {
      intensity = Math.min(1, r / 1.1);
    } else if (metric === "snow") {
      intensity = Math.min(1, s / 3.2);
    } else {
      const { risk_score } = classifyCheckpointClient(w, r, s, loadWeightLb);
      intensity = (risk_score - 1) / 4; // 0 (Low) -> 1 (No Travel)
    }

    return {
      type: "Feature",
      properties: { intensity: Math.max(0.08, intensity) },
      geometry: { type: "Point", coordinates: [pt.lon, pt.lat] },
    };
  });

  return { type: "FeatureCollection", features };
}
