import type maplibregl from "maplibre-gl";
import { readCssToken } from "../theme/riskPalette";
import type { RiskLevel, ThemeMode } from "../types/routing";

export function getBasemapStyleUrl(mode: ThemeMode): string {
  return mode === "dark"
    ? "https://tiles.openfreemap.org/styles/dark"
    : "https://tiles.openfreemap.org/styles/liberty";
}

export function ensureMapLayers(
  map: maplibregl.Map,
  data: {
    routeLinesGeo: GeoJSON.FeatureCollection<GeoJSON.LineString>;
    checkpointsGeo: GeoJSON.FeatureCollection<GeoJSON.Point>;
    heatmapGeo: GeoJSON.FeatureCollection<GeoJSON.Point>;
    palette: Record<RiskLevel, { color: string }>;
  }
): void {
  const { routeLinesGeo, checkpointsGeo, heatmapGeo, palette } = data;
  const stroke = readCssToken("--map-marker-stroke", "#ffffff");

  if (!map.getSource("weather-heatmap")) {
    map.addSource("weather-heatmap", { type: "geojson", data: heatmapGeo });
    map.addLayer({
      id: "weather-heatmap-layer",
      type: "heatmap",
      source: "weather-heatmap",
      paint: {
        "heatmap-weight": ["get", "intensity"],
        "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 3, 1.5, 8, 2.3],
        "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 3, 42, 6, 68, 9, 95],
        "heatmap-opacity": 0.56,
        "heatmap-color": [
          "interpolate",
          ["linear"],
          ["heatmap-density"],
          0,
          "rgba(0,0,0,0)",
          0.16,
          "rgba(56, 189, 248, 0.42)",
          0.36,
          "rgba(16, 185, 129, 0.54)",
          0.56,
          palette.Moderate.color,
          0.74,
          palette.High.color,
          0.88,
          palette.Severe.color,
          1.0,
          palette["No Travel"].color,
        ],
      },
    });
  }

  if (!map.getSource("route-segments")) {
    map.addSource("route-segments", { type: "geojson", data: routeLinesGeo });
    map.addLayer({
      id: "route-casing-layer",
      type: "line",
      source: "route-segments",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "casingColor"],
        "line-width": ["get", "casingWidth"],
        "line-opacity": ["get", "opacity"],
      },
    });
    map.addLayer({
      id: "route-segments-layer",
      type: "line",
      source: "route-segments",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-width": ["get", "width"],
        "line-opacity": ["get", "opacity"],
      },
    });
  }

  if (!map.getSource("route-checkpoints")) {
    map.addSource("route-checkpoints", { type: "geojson", data: checkpointsGeo });
    map.addLayer({
      id: "route-checkpoints-layer",
      type: "circle",
      source: "route-checkpoints",
      paint: {
        "circle-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],
          3,
          ["case", ["get", "isHazard"], 4.5, 2.5],
          6,
          ["case", ["get", "isHazard"], 6, 4],
          9,
          ["case", ["get", "isHazard"], 8, 6],
        ],
        "circle-color": ["get", "color"],
        "circle-stroke-width": ["case", ["get", "isHazard"], 1.75, 1],
        "circle-stroke-color": stroke,
        "circle-opacity": ["case", ["get", "isHazard"], 0.98, 0.88],
      },
    });
  }
}
