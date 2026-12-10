import type { HeatmapGrid, HeatmapMetric } from "../types/routing";
import { getRiskScoreClient } from "./recalculateRisk";

export type Rgba = [number, number, number, number];
export type QuadCoords = [[number, number], [number, number], [number, number], [number, number]];

const WIND_STOPS: [number, Rgba][] = [
  [0, [59, 76, 192, 185]],
  [12, [43, 179, 192, 198]],
  [25, [82, 199, 125, 212]],
  [35, [245, 197, 66, 228]],
  [45, [240, 125, 38, 240]],
  [55, [217, 48, 37, 250]],
];

const RISK_STOPS: [number, Rgba][] = [
  [1.0, [56, 152, 226, 190]],
  [1.45, [34, 197, 174, 200]],
  [1.85, [82, 199, 125, 212]],
  [2.0, [245, 185, 66, 226]],
  [3.0, [240, 115, 36, 236]],
  [4.0, [229, 57, 53, 244]],
  [5.0, [185, 28, 28, 250]],
];

const RAIN_STOPS: [number, Rgba][] = [
  [0.002, [56, 189, 248, 185]],
  [0.1, [14, 165, 233, 212]],
  [0.25, [245, 158, 11, 228]],
  [0.5, [234, 67, 53, 240]],
  [1.0, [185, 28, 28, 250]],
];

const SNOW_STOPS: [number, Rgba][] = [
  [0.002, [125, 211, 252, 190]],
  [0.5, [99, 102, 241, 215]],
  [1.0, [168, 85, 247, 230]],
  [2.0, [225, 29, 72, 242]],
  [3.0, [159, 18, 57, 250]],
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const denom = edge1 - edge0;
  if (denom === 0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / denom));
  return t * t * (3 - 2 * t);
}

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

/**
 * Computes a continuous [1.0..5.0] visual risk score for the heatmap gradient
 * while strictly honoring every discrete Wind/Rain/Snow and Load Weight tier.
 */
export function computeContinuousRiskScore(
  wind: number,
  rain: number,
  snow: number,
  loadWeightLb: number
): number {
  const discrete = getRiskScoreClient(wind, rain, snow, loadWeightLb);
  if (discrete >= 5) return 5.0;
  if (discrete === 1) {
    const prox = Math.max(wind / 25, rain / 0.1, snow / 0.5);
    return 1.0 + Math.max(0, Math.min(1, prox)) * 0.88;
  }
  if (discrete === 2) {
    const prox = Math.max((wind - 25) / 10, (rain - 0.1) / 0.15, (snow - 0.5) / 0.5);
    return 2.0 + Math.max(0, Math.min(0.85, prox * 0.85));
  }
  if (discrete === 3) {
    const prox = Math.max((wind - 35) / 10, (rain - 0.25) / 0.25, (snow - 1.0) / 1.0);
    return 3.0 + Math.max(0, Math.min(0.85, prox * 0.85));
  }
  const prox = Math.max((wind - 45) / 10, (rain - 0.5) / 0.5, (snow - 2.0) / 1.0);
  return 4.0 + Math.max(0, Math.min(0.85, prox * 0.85));
}

export function sampleHeatmapColor(
  metric: HeatmapMetric,
  wind: number,
  rain: number,
  snow: number,
  loadWeightLb: number
): Rgba {
  if (metric === "wind") return lerpColor(wind, WIND_STOPS);
  if (metric === "rain") {
    return rain <= 0.002 ? [100, 149, 237, 105] : lerpColor(rain, RAIN_STOPS);
  }
  if (metric === "snow") {
    return snow <= 0.002 ? [135, 176, 230, 105] : lerpColor(snow, SNOW_STOPS);
  }
  return lerpColor(computeContinuousRiskScore(wind, rain, snow, loadWeightLb), RISK_STOPS);
}

let sharedCanvas: HTMLCanvasElement | null = null;
let drawSequence = 0;

export function getWeatherFieldCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (!sharedCanvas) {
    sharedCanvas = document.createElement("canvas");
    sharedCanvas.width = 160;
    sharedCanvas.height = 96;
  }
  return sharedCanvas;
}

export function drawWeatherFieldToCanvas(
  grid: HeatmapGrid | undefined,
  hourOffset: number,
  metric: HeatmapMetric,
  loadWeightLb: number
): { canvas: HTMLCanvasElement; coordinates: QuadCoords; seq: number } | null {
  const canvas = getWeatherFieldCanvas();
  if (!canvas || !grid || grid.points.length === 0) return null;

  const h = Math.max(0, Math.min(grid.hours_count - 1, Math.round(hourOffset)));
  const safeWeight = Number.isFinite(loadWeightLb) ? loadWeightLb : 0;

  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  for (const pt of grid.points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lon < minLon) minLon = pt.lon;
    if (pt.lon > maxLon) maxLon = pt.lon;
  }

  const rawSpan = Math.hypot(maxLat - minLat, (maxLon - minLon) * 0.75);
  const corridorRadius = Math.max(2.1, Math.min(3.4, rawSpan * 0.16));
  const padLat = corridorRadius * 1.38;
  const padLon = (corridorRadius / 0.75) * 1.38;
  minLat -= padLat;
  maxLat += padLat;
  minLon -= padLon;
  maxLon += padLon;

  const width = 160;
  const height = 96;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const coreRadius = corridorRadius * 0.42;
  const radiusSqLimit = corridorRadius * corridorRadius;

  for (let py = 0; py < height; py++) {
    const lat = maxLat - (py / (height - 1)) * (maxLat - minLat);
    for (let px = 0; px < width; px++) {
      const lon = minLon + (px / (width - 1)) * (maxLon - minLon);
      const idx = (py * width + px) * 4;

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

      if (minD2 >= radiusSqLimit || wSum === 0) {
        data[idx + 3] = 0;
        continue;
      }

      const corridorFade = 1 - smoothstep(coreRadius, corridorRadius, Math.sqrt(minD2));
      if (corridorFade <= 0.01) {
        data[idx + 3] = 0;
        continue;
      }

      const [r, g, b, a] = sampleHeatmapColor(
        metric,
        wWind / wSum,
        wRain / wSum,
        wSnow / wSum,
        safeWeight
      );
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(a * corridorFade);
    }
  }

  ctx.putImageData(img, 0, 0);
  drawSequence += 1;
  return {
    canvas,
    coordinates: [
      [minLon, maxLat],
      [maxLon, maxLat],
      [maxLon, minLat],
      [minLon, minLat],
    ],
    seq: drawSequence,
  };
}

export function probeGridWeatherAt(
  grid: HeatmapGrid | undefined,
  lat: number,
  lon: number,
  hourOffset: number
): { windMph: number; windDirDeg: number; rainInHr: number; snowInHr: number } | null {
  if (!grid || grid.points.length === 0) return null;
  const h = Math.max(0, Math.min(grid.hours_count - 1, Math.round(hourOffset)));
  let wSum = 0, wind = 0, sinD = 0, cosD = 0, rain = 0, snow = 0, minD2 = Infinity;
  for (const pt of grid.points) {
    const d2 = (lat - pt.lat) ** 2 + ((lon - pt.lon) * 0.75) ** 2;
    if (d2 < minD2) minD2 = d2;
    const weight = 1 / (d2 + 0.18);
    const dirRad = ((pt.wind_dir?.[h] ?? 270) * Math.PI) / 180;
    wSum += weight;
    wind += (pt.wind[h] ?? 0) * weight;
    sinD += Math.sin(dirRad) * weight;
    cosD += Math.cos(dirRad) * weight;
    rain += (pt.rain[h] ?? 0) * weight;
    snow += (pt.snow[h] ?? 0) * weight;
  }
  if (wSum === 0 || minD2 > 36) return null;
  const deg = ((Math.atan2(sinD, cosD) * 180) / Math.PI + 360) % 360;
  return {
    windMph: Number((wind / wSum).toFixed(1)),
    windDirDeg: Math.round(deg),
    rainInHr: Number((rain / wSum).toFixed(2)),
    snowInHr: Number((snow / wSum).toFixed(2)),
  };
}
