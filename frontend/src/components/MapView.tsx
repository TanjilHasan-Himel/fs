import { useEffect, useMemo, useRef } from "react";
import maplibregl from "maplibre-gl";
import { getRiskPalette } from "../theme/riskPalette";
import type { AnalyzeResponse, HeatmapMetric, ThemeMode } from "../types/routing";
import {
  buildCheckpointsGeoJson,
  buildHeatmapGeoJson,
  buildSegmentedRouteGeoJson,
} from "../utils/mapGeometry";
import { buildBasemapStyle, ensureMapLayers } from "../utils/mapLayers";

interface MapViewProps {
  themeMode: ThemeMode;
  analysis: AnalyzeResponse | null;
  selectedRouteId: string | null;
  hoveredRouteId: string | null;
  sliderHour: number;
  heatmapMetric: HeatmapMetric;
  loadWeightLb: number;
  fitVersion: number;
  onSelectRoute: (routeId: string) => void;
  onSelectCheckpoint: (routeId: string, index: number) => void;
}

export function MapView(props: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const styleReadyRef = useRef(false);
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
        ? buildSegmentedRouteGeoJson(
            props.analysis.routes,
            props.selectedRouteId,
            props.hoveredRouteId,
            palette
          )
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
    () =>
      buildHeatmapGeoJson(
        props.analysis?.heatmap_grid,
        props.sliderHour,
        props.heatmapMetric,
        props.loadWeightLb
      ),
    [props.analysis?.heatmap_grid, props.sliderHour, props.heatmapMetric, props.loadWeightLb]
  );

  const latestDataRef = useRef({ routeLinesGeo, checkpointsGeo, heatmapGeo, palette });
  latestDataRef.current = { routeLinesGeo, checkpointsGeo, heatmapGeo, palette };

  const loadedThemeRef = useRef<ThemeMode>(props.themeMode);
  const latestThemeRef = useRef<ThemeMode>(props.themeMode);
  latestThemeRef.current = props.themeMode;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBasemapStyle(props.themeMode),
      center: [-96.5, 39.5],
      zoom: 3.7,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    map.on("style.load", () => {
      styleReadyRef.current = true;
      ensureMapLayers(map, latestDataRef.current);
      if (loadedThemeRef.current !== latestThemeRef.current) {
        loadedThemeRef.current = latestThemeRef.current;
        styleReadyRef.current = false;
        map.setStyle(buildBasemapStyle(latestThemeRef.current));
      }
    });

    map.on("click", "route-checkpoints-layer", (e) => {
      const feat = e.features?.[0];
      if (!feat?.properties) return;
      callbacksRef.current.onSelectCheckpoint(
        String(feat.properties.routeId),
        Number(feat.properties.index)
      );
    });

    map.on("click", "route-segments-layer", (e) => {
      const feat = e.features?.[0];
      if (feat?.properties?.routeId) {
        callbacksRef.current.onSelectRoute(String(feat.properties.routeId));
      }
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
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || loadedThemeRef.current === props.themeMode) return;
    loadedThemeRef.current = props.themeMode;
    styleReadyRef.current = false;
    map.setStyle(buildBasemapStyle(props.themeMode));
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
      padding: isDesktop
        ? { top: 60, bottom: 110, left: 420, right: 60 }
        : { top: 40, bottom: 260, left: 24, right: 24 },
      duration: 600,
    });
  }, [props.fitVersion, props.selectedRouteId, props.analysis?.origin.lat, props.analysis?.destination.lat]);

  return (
    <div
      ref={containerRef}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: "var(--z-map)" }}
    />
  );
}
