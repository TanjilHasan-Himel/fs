import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { getRiskPalette } from "../theme/riskPalette";
import type { AnalyzeResponse, HeatmapMetric, ThemeMode } from "../types/routing";
import {
  buildCheckpointsGeoJson,
  buildHeatmapGeoJson,
  buildSegmentedRouteGeoJson,
  interpolateTruckAtHour,
} from "../utils/mapGeometry";
import { ensureMapLayers, getBasemapStyleUrl } from "../utils/mapLayers";
import { createRouteMarkers } from "../utils/mapMarkers";
import { MapControls } from "./MapControls";
import { WeatherParticlesOverlay } from "./WeatherParticlesOverlay";

interface MapViewProps {
  themeMode: ThemeMode;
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
  onToggleTheme: () => void;
}

export function MapView(props: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const truckMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const styleReadyRef = useRef(false);
  const loadedThemeRef = useRef<ThemeMode>(props.themeMode);
  const latestThemeRef = useRef<ThemeMode>(props.themeMode);
  latestThemeRef.current = props.themeMode;
  const [is3D, setIs3D] = useState(false);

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

  const heatmapGeo = useMemo(
    () => buildHeatmapGeoJson(props.analysis?.heatmap_grid, props.sliderHour, props.heatmapMetric, props.loadWeightLb),
    [props.analysis?.heatmap_grid, props.sliderHour, props.heatmapMetric, props.loadWeightLb]
  );

  const latestDataRef = useRef({ routeLinesGeo, checkpointsGeo, heatmapGeo, palette });
  latestDataRef.current = { routeLinesGeo, checkpointsGeo, heatmapGeo, palette };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getBasemapStyleUrl(props.themeMode),
      center: [-96.5, 39.5],
      zoom: 3.7,
      maxPitch: 75,
    });

    map.on("style.load", () => {
      styleReadyRef.current = true;
      ensureMapLayers(map, latestDataRef.current);
      if (loadedThemeRef.current !== latestThemeRef.current) {
        loadedThemeRef.current = latestThemeRef.current;
        styleReadyRef.current = false;
        map.setStyle(getBasemapStyleUrl(latestThemeRef.current));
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

    for (const layer of ["route-checkpoints-layer", "route-segments-layer"]) {
      map.on("mouseenter", layer, () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", layer, () => {
        map.getCanvas().style.cursor = "";
      });
    }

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
    if (!map || loadedThemeRef.current === props.themeMode) return;
    loadedThemeRef.current = props.themeMode;
    styleReadyRef.current = false;
    map.setStyle(getBasemapStyleUrl(props.themeMode));
  }, [props.themeMode]);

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
    (map.getSource("weather-heatmap") as maplibregl.GeoJSONSource | undefined)?.setData(heatmapGeo);
  }, [heatmapGeo]);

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

  // Animated Truck Position synced with 0-48h sliderHour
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

  // Live GPS user location flyTo + pulsing dot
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
      padding: isDesktop ? { top: 64, bottom: 100, left: 410, right: 80 } : { top: 40, bottom: 260, left: 24, right: 24 },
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
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: "var(--z-map)" }}
      />
      <WeatherParticlesOverlay
        map={mapInstance}
        grid={props.analysis?.heatmap_grid}
        hourOffset={props.sliderHour}
        metric={props.heatmapMetric}
      />
      <MapControls
        themeMode={props.themeMode}
        is3D={is3D}
        hasRoutes={Boolean(props.analysis)}
        onZoomIn={() => mapRef.current?.zoomIn({ duration: 250 })}
        onZoomOut={() => mapRef.current?.zoomOut({ duration: 250 })}
        onFitAll={props.onFitAll}
        onLocateMe={props.onLocateMe}
        onToggle3D={toggle3D}
        onToggleTheme={props.onToggleTheme}
      />
    </>
  );
}
