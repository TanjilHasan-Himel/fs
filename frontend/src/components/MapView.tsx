import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { getRiskPalette } from "../theme/riskPalette";
import type { AnalyzeResponse, HeatmapMetric, MapBasemap, ThemeMode } from "../types/routing";
import {
  buildCheckpointsGeoJson,
  buildSegmentedRouteGeoJson,
  interpolateTruckAtHour,
} from "../utils/mapGeometry";
import { ensureMapLayers, getBasemapStyle } from "../utils/mapLayers";
import { createRouteMarkers } from "../utils/mapMarkers";
import { buildWeatherFieldImage, probeGridWeatherAt } from "../utils/weatherFieldCanvas";
import { classifyCheckpointClient } from "../utils/recalculateRisk";
import { MapControls } from "./MapControls";
import { WeatherParticlesOverlay } from "./WeatherParticlesOverlay";

interface MapViewProps {
  themeMode: ThemeMode;
  basemap: MapBasemap;
  analysis: AnalyzeResponse | null;
  selectedRouteId: string | null;
  hoveredRouteId: string | null;
  sliderHour: number;
  heatmapMetric: HeatmapMetric;
  loadWeightLb: number;
  fitVersion: number;
  userCoord: [number, number] | null;
  onSelectRoute: (routeId: string) => void;
  onSelectCheckpoint: (routeId: string, index: number) => void;
  onFitAll: () => void;
  onLocateMe: () => void;
}

export function MapView(props: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const truckMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const styleReadyRef = useRef(false);
  const loadedBasemapRef = useRef<MapBasemap>(props.basemap);
  const latestBasemapRef = useRef<MapBasemap>(props.basemap);
  latestBasemapRef.current = props.basemap;
  const [is3D, setIs3D] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapProbe, setMapProbe] = useState<{
    lat: number;
    lon: number;
    windMph: number;
    windDirDeg: number;
    rainInHr: number;
    snowInHr: number;
    riskLevel: string;
  } | null>(null);
  const probeRef = useRef({
    grid: props.analysis?.heatmap_grid,
    hour: props.sliderHour,
    weight: props.loadWeightLb,
  });
  probeRef.current = {
    grid: props.analysis?.heatmap_grid,
    hour: props.sliderHour,
    weight: props.loadWeightLb,
  };

  const callbacksRef = useRef({
    onSelectRoute: props.onSelectRoute,
    onSelectCheckpoint: props.onSelectCheckpoint,
  });
  callbacksRef.current = {
    onSelectRoute: props.onSelectRoute,
    onSelectCheckpoint: props.onSelectCheckpoint,
  };

  const palette = useMemo(() => getRiskPalette(props.themeMode), [props.themeMode]);

  const routeLinesGeo = useMemo(
    () =>
      props.analysis
        ? buildSegmentedRouteGeoJson(props.analysis.routes, props.selectedRouteId, props.hoveredRouteId, palette)
        : { type: "FeatureCollection" as const, features: [] },
    [props.analysis, props.selectedRouteId, props.hoveredRouteId, palette]
  );

  const checkpointsGeo = useMemo(
    () =>
      props.analysis
        ? buildCheckpointsGeoJson(props.analysis.routes, props.selectedRouteId, palette)
        : { type: "FeatureCollection" as const, features: [] },
    [props.analysis, props.selectedRouteId, palette]
  );

  const fieldImage = useMemo(
    () => buildWeatherFieldImage(props.analysis?.heatmap_grid, props.sliderHour, props.heatmapMetric, props.loadWeightLb),
    [props.analysis?.heatmap_grid, props.sliderHour, props.heatmapMetric, props.loadWeightLb]
  );

  const latestDataRef = useRef({ routeLinesGeo, checkpointsGeo, fieldImage, palette });
  latestDataRef.current = { routeLinesGeo, checkpointsGeo, fieldImage, palette };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getBasemapStyle(props.basemap),
      center: [-96.5, 39.5],
      zoom: 3.7,
      maxPitch: 75,
    });

    map.on("style.load", () => {
      styleReadyRef.current = true;
      setMapReady(true);
      ensureMapLayers(map, latestDataRef.current);
      if (loadedBasemapRef.current !== latestBasemapRef.current) {
        loadedBasemapRef.current = latestBasemapRef.current;
        styleReadyRef.current = false;
        map.setStyle(getBasemapStyle(latestBasemapRef.current));
      }
    });

    map.on("click", "route-checkpoints-layer", (e) => {
      const feat = e.features?.[0];
      if (feat?.properties) {
        callbacksRef.current.onSelectCheckpoint(String(feat.properties.routeId), Number(feat.properties.index));
      }
    });

    map.on("click", "route-segments-layer", (e) => {
      const feat = e.features?.[0];
      if (feat?.properties?.routeId) callbacksRef.current.onSelectRoute(String(feat.properties.routeId));
    });

    map.on("click", (e) => {
      const hitLayers = map.queryRenderedFeatures(e.point, {
        layers: ["route-checkpoints-layer", "route-segments-layer"],
      });
      if (hitLayers.length > 0) return;
      const probed = probeGridWeatherAt(
        probeRef.current.grid,
        e.lngLat.lat,
        e.lngLat.lng,
        probeRef.current.hour
      );
      if (!probed) {
        setMapProbe(null);
        return;
      }
      const cls = classifyCheckpointClient(
        probed.windMph,
        probed.rainInHr,
        probed.snowInHr,
        probeRef.current.weight
      );
      setMapProbe({
        lat: Number(e.lngLat.lat.toFixed(2)),
        lon: Number(e.lngLat.lng.toFixed(2)),
        ...probed,
        riskLevel: cls.risk_level,
      });
    });

    const hoverPopup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 10,
      className: "checkpoint-hover-popup",
    });

    map.on("mouseenter", "route-checkpoints-layer", (e) => {
      map.getCanvas().style.cursor = "pointer";
      const feat = e.features?.[0];
      if (!feat?.properties || feat.geometry.type !== "Point") return;
      const eta = new Date(String(feat.properties.etaUtc)).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      });
      const coords = feat.geometry.coordinates as [number, number];
      hoverPopup
        .setLngLat(coords)
        .setText(
          `Mi ${Math.round(Number(feat.properties.mileMarker))} • ETA ${eta} • ${Math.round(Number(feat.properties.windMph))} mph (${String(feat.properties.riskLevel)})`
        )
        .addTo(map);
    });
    map.on("mouseleave", "route-checkpoints-layer", () => {
      map.getCanvas().style.cursor = "";
      hoverPopup.remove();
    });

    map.on("mouseenter", "route-segments-layer", () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "route-segments-layer", () => {
      map.getCanvas().style.cursor = "";
    });

    mapRef.current = map;
    setMapInstance(map);
    return () => {
      markersRef.current.forEach((m) => m.remove());
      truckMarkerRef.current?.remove();
      userMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapInstance(null);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || loadedBasemapRef.current === props.basemap) return;
    loadedBasemapRef.current = props.basemap;
    styleReadyRef.current = false;
    map.setStyle(getBasemapStyle(props.basemap));
  }, [props.basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource("route-segments") as maplibregl.GeoJSONSource | undefined)?.setData(routeLinesGeo);
  }, [routeLinesGeo]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource("route-checkpoints") as maplibregl.GeoJSONSource | undefined)?.setData(checkpointsGeo);
  }, [checkpointsGeo]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const src = map.getSource("weather-field-image") as maplibregl.ImageSource | undefined;
    if (src && fieldImage) {
      src.updateImage(fieldImage);
      map.setPaintProperty("weather-field-layer", "raster-opacity", 0.65);
    } else if (map.getLayer("weather-field-layer")) {
      map.setPaintProperty("weather-field-layer", "raster-opacity", 0);
    }
  }, [fieldImage]);

  useEffect(() => {
    const map = mapRef.current;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (!map || !props.analysis) return;

    markersRef.current = createRouteMarkers(
      map,
      props.analysis,
      props.selectedRouteId,
      palette,
      (id) => callbacksRef.current.onSelectRoute(id)
    );
  }, [props.analysis, props.selectedRouteId, palette]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !props.analysis) {
      truckMarkerRef.current?.remove();
      truckMarkerRef.current = null;
      return;
    }
    const activeRoute =
      props.analysis.routes.find((r) => r.id === props.selectedRouteId) ?? props.analysis.routes[0];
    const truck = interpolateTruckAtHour(activeRoute, props.sliderHour);
    if (!truck) return;

    if (!truckMarkerRef.current) {
      const el = document.createElement("div");
      el.className = "truck-live-marker";
      truckMarkerRef.current = new maplibregl.Marker({ element: el }).setLngLat(truck.coord).addTo(map);
    } else {
      truckMarkerRef.current.setLngLat(truck.coord);
    }
    truckMarkerRef.current.getElement().textContent = truck.arrived
      ? `Arrived • ${Math.round(truck.mileMarker)} mi`
      : `Truck • ${Math.round(truck.mileMarker)} mi`;
  }, [props.analysis, props.selectedRouteId, props.sliderHour]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !props.userCoord) return;
    userMarkerRef.current?.remove();
    const el = document.createElement("div");
    el.style.cssText = "width:14px;height:14px;border-radius:50%;background:#1a73e8;border:2.5px solid #fff;box-shadow:0 0 0 8px rgba(26,115,232,0.25);";
    userMarkerRef.current = new maplibregl.Marker({ element: el }).setLngLat(props.userCoord).addTo(map);
    map.flyTo({ center: props.userCoord, zoom: 11, duration: 900 });
  }, [props.userCoord]);

  const lastFitVersionRef = useRef(props.fitVersion);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !props.analysis) return;
    const isFitAll = lastFitVersionRef.current !== props.fitVersion;
    lastFitVersionRef.current = props.fitVersion;

    const selected = props.analysis.routes.find((r) => r.id === props.selectedRouteId);
    const targetRoutes = isFitAll || !selected ? props.analysis.routes : [selected];
    const coords = targetRoutes.flatMap((r) => r.coordinates);
    if (coords.length === 0) return;

    const bounds = coords.reduce(
      (b, c) => b.extend(c as [number, number]),
      new maplibregl.LngLatBounds(coords[0], coords[0])
    );
    const isDesktop = window.innerWidth >= 900;
    map.fitBounds(bounds, {
      padding: isDesktop ? { top: 64, bottom: 100, left: 390, right: 90 } : { top: 40, bottom: 260, left: 24, right: 24 },
      duration: 600,
    });
  }, [props.fitVersion, props.selectedRouteId, props.analysis?.origin.lat, props.analysis?.destination.lat]);

  const toggle3D = () => {
    const next = !is3D;
    setIs3D(next);
    mapRef.current?.easeTo({ pitch: next ? 55 : 0, bearing: next ? -18 : 0, duration: 550 });
  };

  return (
    <>
      <div
        ref={containerRef}
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh" }}
      />
      {!mapReady && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1,
            background: "linear-gradient(120deg, var(--bg-canvas) 25%, var(--surface-pill) 50%, var(--bg-canvas) 75%)",
            backgroundSize: "200% 100%",
            animation: "mapShimmer 1.4s infinite linear",
            pointerEvents: "none",
          }}
        />
      )}
      <WeatherParticlesOverlay
        map={mapInstance}
        grid={props.analysis?.heatmap_grid}
        hourOffset={props.sliderHour}
        metric={props.heatmapMetric}
      />
      {mapProbe && (
        <div
          className="floating-pill tabular-nums"
          onClick={() => setMapProbe(null)}
          title="Click to dismiss"
          style={{
            position: "fixed",
            top: 16,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 25,
            padding: "6px 14px",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <span>({mapProbe.lat}, {mapProbe.lon})</span>
          <span>• {mapProbe.windMph} mph ({mapProbe.windDirDeg}°)</span>
          <span>• Rain {mapProbe.rainInHr} in/h</span>
          <span>• Snow {mapProbe.snowInHr} in/h</span>
          <strong>{mapProbe.riskLevel}</strong>
        </div>
      )}
      <MapControls
        metric={props.heatmapMetric}
        is3D={is3D}
        hasRoutes={Boolean(props.analysis)}
        onZoomIn={() => mapRef.current?.zoomIn({ duration: 250 })}
        onZoomOut={() => mapRef.current?.zoomOut({ duration: 250 })}
        onFitAll={props.onFitAll}
        onLocateMe={props.onLocateMe}
        onToggle3D={toggle3D}
      />
    </>
  );
}
