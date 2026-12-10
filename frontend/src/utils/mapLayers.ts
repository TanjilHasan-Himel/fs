import type maplibregl from "maplibre-gl";
import { readCssToken } from "../theme/riskPalette";
import type { RiskLevel, ThemeMode } from "../types/routing";

export function buildBasemapStyle(mode: ThemeMode): maplibregl.StyleSpecification {
  const tile =
    mode === "dark"
      ? "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png"
      : "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png";
  return {
    version: 8,
    sources: {
      carto: {
        type: "raster",
        tiles: [tile],
        tileSize: 256,
        attribution: "© OpenStreetMap contributors © CARTO",
      },
    },
    layers: [{ id: "carto-base", type: "raster", source: "carto" }],
  };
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

  if (!map.getSource("weather-heatmap")) {
    map.addSource("weather-heatmap", { type: "geojson", data: heatmapGeo });
    map.addLayer({
      id: "weather-heatmap-layer",
      type: "heatmap",
      source: "weather-heatmap",
      paint: {
        "heatmap-weight": ["get", "intensity"],
        "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 3, 1.1, 8, 1.8],
        "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 3, 28, 7, 56, 10, 82],
        "heatmap-opacity": 0.68,
        "heatmap-color": [
          "interpolate",
          ["linear"],
          ["heatmap-density"],
          0,
          "rgba(0,0,0,0)",
          0.2,
          palette.Low.color,
          0.45,
          palette.Moderate.color,
          0.68,
          palette.High.color,
          0.85,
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
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 4.5, 8, 7],
        "circle-color": ["get", "color"],
        "circle-stroke-width": 1.75,
        "circle-stroke-color": readCssToken("--map-marker-stroke", "#ffffff"),
      },
    });
  }
}
