import type { HeatmapGrid, HeatmapMetric } from "../types/routing";
import { getRiskScoreClient } from "./recalculateRisk";

type Rgba = [number, number, number, number];

const WIND_STOPS: [number, Rgba][] = [
  [0, [59, 76, 192, 130]],
  [12, [43, 179, 192, 145]],
  [25, [82, 199, 125, 160]],
  [35, [245, 197, 66, 180]],
  [45, [240, 125, 38, 195]],
  [55, [217, 48, 37, 210]],
];

const RISK_STOPS: [number, Rgba][] = [
  [1.0, [56, 152, 226, 115]],
  [2.0, [245, 185, 66, 165]],
  [3.0, [240, 115, 36, 185]],
  [4.0, [229, 57, 53, 200]],
  [5.0, [185, 28, 28, 215]],
];

function lerpColor(val: number, stops: [number, Rgba][]): Rgba {
  if (val <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [v0, c0] = stops[i];
    const [v1, c1] = stops[i + 1];
    if (val <= v1) {
      const t = (val - v0) / (v1 - v0 || 1);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * t),
        Math.round(c0[1] + (c1[1] - c0[1]) * t),
        Math.round(c0[2] + (c1[2] - c0[2]) * t),
        Math.round(c0[3] + (c1[3] - c0[3]) * t),
      ];
    }
  }
  return stops[stops.length - 1][1];
}

function colorForValue(
  metric: HeatmapMetric,
  wind: number,
  rain: number,
  snow: number,
  loadWeightLb: number
): Rgba {
  if (metric === "wind") return lerpColor(wind, WIND_STOPS);
  if (metric === "rain") {
    if (rain <= 0.01) return [56, 189, 248, 25];
    return lerpColor(rain, [
      [0.01, [56, 189, 248, 120]],
      [0.1, [14, 165, 233, 155]],
      [0.25, [245, 158, 11, 180]],
      [0.5, [234, 67, 53, 200]],
      [1.0, [185, 28, 28, 215]],
    ]);
  }
  if (metric === "snow") {
    if (snow <= 0.01) return [186, 230, 253, 25];
    return lerpColor(snow, [
      [0.01, [125, 211, 252, 120]],
      [0.5, [99, 102, 241, 160]],
      [1.0, [168, 85, 247, 185]],
      [2.0, [225, 29, 72, 205]],
      [3.0, [159, 18, 57, 220]],
    ]);
  }
  const score = getRiskScoreClient(wind, rain, snow, loadWeightLb);
  return lerpColor(score, RISK_STOPS);
}

let sharedCanvas: HTMLCanvasElement | null = null;

export function buildWeatherFieldImage(
  grid: HeatmapGrid | undefined,
  hourOffset: number,
  metric: HeatmapMetric,
  loadWeightLb: number
): {
  url: string;
  coordinates: [[number, number], [number, number], [number, number], [number, number]];
} | null {
  if (!grid || grid.points.length === 0 || typeof document === "undefined") return null;

  const h = Math.max(0, Math.min(grid.hours_count - 1, Math.round(hourOffset)));
  const safeWeight = Number.isFinite(loadWeightLb) ? loadWeightLb : 0;

  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  for (const pt of grid.points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lon < minLon) minLon = pt.lon;
    if (pt.lon > maxLon) maxLon = pt.lon;
  }
  const padLat = Math.max(1.2, (maxLat - minLat) * 0.28);
  const padLon = Math.max(1.8, (maxLon - minLon) * 0.16);
  minLat -= padLat;
  maxLat += padLat;
  minLon -= padLon;
  maxLon += padLon;

  const width = 96;
  const height = 56;
  if (!sharedCanvas) {
    sharedCanvas = document.createElement("canvas");
  }
  sharedCanvas.width = width;
  sharedCanvas.height = height;
  const ctx = sharedCanvas.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const maxCorridorDistSq = Math.max(2.5, ((maxLat - minLat) * 0.35) ** 2);

  for (let py = 0; py < height; py++) {
    const lat = maxLat - (py / (height - 1)) * (maxLat - minLat);
    for (let px = 0; px < width; px++) {
      const lon = minLon + (px / (width - 1)) * (maxLon - minLon);

      let wSum = 0, wWind = 0, wRain = 0, wSnow = 0, minD2 = Infinity;
      for (const pt of grid.points) {
        const dLat = lat - pt.lat;
        const dLon = (lon - pt.lon) * 0.75;
        const d2 = dLat * dLat + dLon * dLon;
        if (d2 < minD2) minD2 = d2;
        const weight = 1 / (d2 + 0.18);
        wSum += weight;
        wWind += (pt.wind[h] ?? 0) * weight;
        wRain += (pt.rain[h] ?? 0) * weight;
        wSnow += (pt.snow[h] ?? 0) * weight;
      }

      const idx = (py * width + px) * 4;
      const edgeFade = Math.max(0, 1 - minD2 / maxCorridorDistSq);
      if (edgeFade <= 0.02 || wSum === 0) {
        data[idx + 3] = 0;
        continue;
      }

      const [r, g, b, a] = colorForValue(
        metric,
        wWind / wSum,
        wRain / wSum,
        wSnow / wSum,
        safeWeight
      );
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(a * Math.pow(edgeFade, 0.55));
    }
  }

  ctx.putImageData(img, 0, 0);
  return {
    url: sharedCanvas.toDataURL("image/png"),
    coordinates: [
      [minLon, maxLat],
      [maxLon, maxLat],
      [maxLon, minLat],
      [minLon, minLat],
    ],
  };
}
