import type maplibregl from "maplibre-gl";
import { readCssToken } from "../theme/riskPalette";
import type { MapBasemap, RiskLevel } from "../types/routing";
import { getWeatherFieldCanvas, type QuadCoords } from "./weatherFieldCanvas";

const DEFAULT_COORDS: QuadCoords = [
  [-105, 42],
  [-87, 42],
  [-87, 39],
  [-105, 39],
];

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

function findLabelBeforeId(map: maplibregl.Map): string | undefined {
  if (map.getLayer("esri-labels")) return "esri-labels";
  const layers = map.getStyle().layers ?? [];
  const symbolLayer = layers.find((layer) => {
    if (layer.type !== "symbol") return false;
    const layout = (layer as { layout?: Record<string, unknown> }).layout;
    return Boolean(layout && layout["text-field"]);
  });
  return symbolLayer?.id;
}

let activeRenderSeq = 0;

export function syncWeatherCanvasLayer(
  map: maplibregl.Map,
  fieldFrame: { canvas: HTMLCanvasElement; coordinates: QuadCoords; seq: number } | null,
  basemap: MapBasemap
): void {
  const src = map.getSource("weather-field-canvas") as maplibregl.CanvasSource | undefined;
  const layer = map.getLayer("weather-field-layer");
  if (!layer) return;

  if (src && fieldFrame) {
    activeRenderSeq = fieldFrame.seq;
    src.setCoordinates(fieldFrame.coordinates);
    src.play();
    map.setPaintProperty("weather-field-layer", "raster-opacity", basemap === "dark" ? 0.68 : 0.74);
    map.triggerRepaint();
    const expectedSeq = fieldFrame.seq;
    map.once("render", () => {
      if (activeRenderSeq === expectedSeq) {
        (map.getSource("weather-field-canvas") as maplibregl.CanvasSource | undefined)?.pause();
      }
    });
  } else {
    map.setPaintProperty("weather-field-layer", "raster-opacity", 0);
  }
}

export function ensureMapLayers(
  map: maplibregl.Map,
  data: {
    routeLinesGeo: GeoJSON.FeatureCollection<GeoJSON.LineString>;
    checkpointsGeo: GeoJSON.FeatureCollection<GeoJSON.Point>;
    fieldFrame: { canvas: HTMLCanvasElement; coordinates: QuadCoords; seq: number } | null;
    basemap: MapBasemap;
    palette: Record<RiskLevel, { color: string }>;
  }
): void {
  const { routeLinesGeo, checkpointsGeo, fieldFrame, basemap } = data;
  const stroke = readCssToken("--map-marker-stroke", "#ffffff");
  const canvas = fieldFrame?.canvas ?? getWeatherFieldCanvas();

  if (canvas && !map.getSource("weather-field-canvas")) {
    map.addSource("weather-field-canvas", {
      type: "canvas",
      canvas,
      coordinates: fieldFrame?.coordinates ?? DEFAULT_COORDS,
      animate: false,
    });
    map.addLayer(
      {
        id: "weather-field-layer",
        type: "raster",
        source: "weather-field-canvas",
        paint: {
          "raster-opacity": fieldFrame ? (basemap === "dark" ? 0.68 : 0.74) : 0,
          "raster-resampling": "linear",
          "raster-fade-duration": 0,
        },
      },
      findLabelBeforeId(map)
    );
    syncWeatherCanvasLayer(map, fieldFrame, basemap);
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
          ["case", ["get", "isSelected"], ["case", ["get", "isHazard"], 4.5, 2.5], ["case", ["get", "isHazard"], 3.5, 1.8]],
          6,
          ["case", ["get", "isSelected"], ["case", ["get", "isHazard"], 6, 3.8], ["case", ["get", "isHazard"], 4.8, 2.6]],
          9,
          ["case", ["get", "isSelected"], ["case", ["get", "isHazard"], 8, 5.5], ["case", ["get", "isHazard"], 6.2, 3.8]],
        ],
        "circle-color": ["get", "color"],
        "circle-stroke-width": ["case", ["get", "isHazard"], 1.5, ["case", ["get", "isSelected"], 1, 0.6]],
        "circle-stroke-color": stroke,
        "circle-opacity": ["case", ["get", "isHazard"], 0.96, ["case", ["get", "isSelected"], 0.88, 0.58]],
      },
    });
  }
}
