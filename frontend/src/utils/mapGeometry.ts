import { RISK_SCORE, readCssToken } from "../theme/riskPalette";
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
  const lowRoute = readCssToken("--route-low", "#1a73e8");
  const lowCasing = readCssToken("--route-low-casing", "#1557b0");
  const altFill = readCssToken("--route-unselected", "#aecbfa");
  const altCasing = readCssToken("--route-unselected-casing", "#6b8cc7");

  for (const route of routes) {
    const isSelected = route.id === selectedRouteId;
    const isHovered = route.id === hoveredRouteId;
    const width = isSelected ? 5.5 : isHovered ? 5 : 4;
    const casingWidth = isSelected ? 9 : isHovered ? 8 : 6.5;
    const opacity = isSelected || isHovered ? 1 : 0.85;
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

      const color =
        segRisk === "Low" ? (isSelected ? lowRoute : altFill) : palette[segRisk].color;
      const casingColor =
        isSelected || segRisk !== "Low" ? (segRisk === "Low" ? lowCasing : "#1e293b") : altCasing;

      features.push({
        type: "Feature",
        properties: {
          routeId: route.id,
          color,
          casingColor,
          width,
          casingWidth,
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
  if (routes.length === 0) return { type: "FeatureCollection", features: [] };

  const activeId = selectedRouteId ?? routes[0].id;
  const lowRoute = readCssToken("--route-low", "#1a73e8");
  const altFill = readCssToken("--route-unselected", "#aecbfa");
  const features: GeoJSON.Feature<GeoJSON.Point>[] = [];

  for (const route of routes) {
    const isSelected = route.id === activeId;
    for (const cp of route.checkpoints) {
      const color =
        cp.risk_level === "Low"
          ? isSelected
            ? lowRoute
            : altFill
          : palette[cp.risk_level].color;
      features.push({
        type: "Feature",
        properties: {
          routeId: route.id,
          routeName: route.name,
          index: cp.index,
          color,
          riskLevel: cp.risk_level,
          isHazard:
            cp.risk_level === "High" || cp.risk_level === "Severe" || cp.risk_level === "No Travel",
          isSelected,
          mileMarker: cp.mile_marker,
          etaUtc: cp.eta_utc,
          windMph: cp.wind_mph,
        },
        geometry: { type: "Point", coordinates: [cp.lon, cp.lat] },
      });
    }
  }

  features.sort((a, b) => Number(a.properties?.isSelected) - Number(b.properties?.isSelected));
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
      intensity = Math.max(0.18, Math.min(1, w / 55));
    } else if (metric === "rain") {
      intensity = r > 0 ? Math.max(0.25, Math.min(1, r / 1.0)) : 0.08;
    } else if (metric === "snow") {
      intensity = s > 0 ? Math.max(0.25, Math.min(1, s / 3.0)) : 0.08;
    } else {
      const score = getRiskScoreClient(w, r, s, safeWeight);
      intensity = Math.max(0.22, (score - 1) / 4);
    }

    return {
      type: "Feature",
      properties: { intensity },
      geometry: { type: "Point", coordinates: [pt.lon, pt.lat] },
    };
  });

  return { type: "FeatureCollection", features };
}

export function pickRouteCalloutPoints(routes: RouteOption[]): { route: RouteOption; coord: [number, number] }[] {
  const placed: [number, number][] = [];
  const candidateFracs = [0.28, 0.72, 0.5, 0.18, 0.82];

  return routes.map((route, idx) => {
    const coords = route.coordinates;
    if (coords.length === 0) return { route, coord: [0, 0] as [number, number] };

    let bestCoord = coords[Math.floor(coords.length * candidateFracs[idx % candidateFracs.length])];
    let bestMinDist = -1;

    for (const frac of candidateFracs) {
      const c = coords[Math.min(coords.length - 1, Math.max(0, Math.floor(coords.length * frac)))];
      const minDist =
        placed.length === 0
          ? 1
          : Math.min(...placed.map((p) => Math.hypot(c[0] - p[0], c[1] - p[1])));
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestCoord = c;
      }
    }
    placed.push(bestCoord);
    return { route, coord: bestCoord };
  });
}

export function interpolateTruckAtHour(
  route: RouteOption | undefined,
  hourOffset: number
): { coord: [number, number]; mileMarker: number; windMph: number; arrived: boolean } | null {
  if (!route || route.checkpoints.length === 0) return null;
  const cps = route.checkpoints;
  const targetSec = Math.max(0, hourOffset) * 3600;

  if (targetSec <= cps[0].eta_seconds) {
    return { coord: [cps[0].lon, cps[0].lat], mileMarker: cps[0].mile_marker, windMph: cps[0].wind_mph, arrived: false };
  }
  const last = cps[cps.length - 1];
  if (targetSec >= last.eta_seconds) {
    return { coord: [last.lon, last.lat], mileMarker: last.mile_marker, windMph: last.wind_mph, arrived: true };
  }

  for (let i = 0; i < cps.length - 1; i++) {
    const a = cps[i];
    const b = cps[i + 1];
    if (targetSec >= a.eta_seconds && targetSec <= b.eta_seconds) {
      const span = b.eta_seconds - a.eta_seconds || 1;
      const t = (targetSec - a.eta_seconds) / span;
      return {
        coord: [a.lon + (b.lon - a.lon) * t, a.lat + (b.lat - a.lat) * t],
        mileMarker: Number((a.mile_marker + (b.mile_marker - a.mile_marker) * t).toFixed(1)),
        windMph: Number((a.wind_mph + (b.wind_mph - a.wind_mph) * t).toFixed(1)),
        arrived: false,
      };
    }
  }
  return { coord: [last.lon, last.lat], mileMarker: last.mile_marker, windMph: last.wind_mph, arrived: true };
}
