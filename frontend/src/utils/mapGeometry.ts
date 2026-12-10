import { RISK_SCORE } from "../theme/riskPalette";
import type { HeatmapGrid, HeatmapMetric, RiskLevel, RouteOption } from "../types/routing";
import { getRiskScoreClient } from "./recalculateRisk";

const EARTH_RADIUS_MI = 3958.7613;

function haversineMi(a: [number, number], b: [number, number]): number {
  const toRad = Math.PI / 180;
  const lat1 = a[1] * toRad;
  const lat2 = b[1] * toRad;
  const dLat = (b[1] - a[1]) * toRad;
  const dLon = (b[0] - a[0]) * toRad;
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.min(1, Math.sqrt(s)));
}

function buildScaledMiles(coords: [number, number][], totalMiles: number): number[] {
  const raw = [0];
  for (let i = 1; i < coords.length; i++) {
    raw.push(raw[i - 1] + haversineMi(coords[i - 1], coords[i]));
  }
  const scale = totalMiles / (raw[raw.length - 1] || 1);
  return raw.map((d) => d * scale);
}

function sliceByMileSpan(
  coords: [number, number][],
  cumMiles: number[],
  startMi: number,
  endMi: number,
  startCoord: [number, number],
  endCoord: [number, number]
): [number, number][] {
  const pts: [number, number][] = [startCoord];
  for (let idx = 0; idx < coords.length; idx++) {
    if (cumMiles[idx] > startMi && cumMiles[idx] < endMi) {
      pts.push(coords[idx]);
    }
  }
  pts.push(endCoord);
  return pts;
}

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

    const cumMiles = buildScaledMiles(coords, route.distance_miles || 1);
    for (let i = 0; i < cps.length - 1; i++) {
      const segCoords = sliceByMileSpan(
        coords,
        cumMiles,
        cps[i].mile_marker,
        cps[i + 1].mile_marker,
        [cps[i].lon, cps[i].lat],
        [cps[i + 1].lon, cps[i + 1].lat]
      );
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
        geometry: { type: "LineString", coordinates: segCoords },
      });
    }
  }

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

  const safeWeight = Number.isFinite(loadWeightLb) ? loadWeightLb : 0;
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
      const score = getRiskScoreClient(w, r, s, safeWeight);
      intensity = (score - 1) / 4;
    }

    return {
      type: "Feature",
      properties: { intensity: Math.max(0.08, intensity) },
      geometry: { type: "Point", coordinates: [pt.lon, pt.lat] },
    };
  });

  return { type: "FeatureCollection", features };
}
