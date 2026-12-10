import type maplibregl from "maplibre-gl";
import { readCssToken } from "../theme/riskPalette";
import type { MapBasemap, RiskLevel } from "../types/routing";

const SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    esri: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Tiles © Esri — World Imagery",
    },
    esriRoads: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
    },
    esriLabels: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
    },
  },
  layers: [
    { id: "esri-satellite", type: "raster", source: "esri" },
    { id: "esri-roads", type: "raster", source: "esriRoads", paint: { "raster-opacity": 0.78 } },
    { id: "esri-labels", type: "raster", source: "esriLabels" },
  ],
};

export function getBasemapStyle(basemap: MapBasemap): string | maplibregl.StyleSpecification {
  if (basemap === "satellite") return SATELLITE_STYLE;
  if (basemap === "dark") return "https://tiles.openfreemap.org/styles/dark";
  return "https://tiles.openfreemap.org/styles/liberty";
}

export function ensureMapLayers(
  map: maplibregl.Map,
  data: {
    routeLinesGeo: GeoJSON.FeatureCollection<GeoJSON.LineString>;
    checkpointsGeo: GeoJSON.FeatureCollection<GeoJSON.Point>;
    fieldImage: {
      url: string;
      coordinates: [[number, number], [number, number], [number, number], [number, number]];
    } | null;
    palette: Record<RiskLevel, { color: string }>;
  }
): void {
  const { routeLinesGeo, checkpointsGeo, fieldImage } = data;
  const stroke = readCssToken("--map-marker-stroke", "#ffffff");

  if (!map.getSource("weather-field-image")) {
    const fallbackImg =
      fieldImage ?? {
        url: "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=",
        coordinates: [[-105, 42], [-87, 42], [-87, 39], [-105, 39]] as [
          [number, number],
          [number, number],
          [number, number],
          [number, number],
        ],
      };
    map.addSource("weather-field-image", {
      type: "image",
      url: fallbackImg.url,
      coordinates: fallbackImg.coordinates,
    });
    map.addLayer({
      id: "weather-field-layer",
      type: "raster",
      source: "weather-field-image",
      paint: {
        "raster-opacity": fieldImage ? 0.65 : 0,
        "raster-resampling": "linear",
        "raster-fade-duration": 0,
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
          ["case", ["get", "isHazard"], 6, 3.8],
          9,
          ["case", ["get", "isHazard"], 8, 5.5],
        ],
        "circle-color": ["get", "color"],
        "circle-stroke-width": ["case", ["get", "isHazard"], 1.75, 1],
        "circle-stroke-color": stroke,
        "circle-opacity": ["case", ["get", "isHazard"], 0.98, 0.85],
      },
    });
  }
}
