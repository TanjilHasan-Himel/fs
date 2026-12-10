import { classifyCheckpointClient, recalculateAnalysisForWeight } from "./recalculateRisk";
import { buildSegmentedRouteGeoJson, buildHeatmapGeoJson } from "./mapGeometry";
import type { AnalyzeResponse } from "../types/routing";

function assertEq<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function runTest(name: string, fn: () => void): void {
  fn();
  console.log(`PASS ${name}`);
}

runTest("classifyCheckpointClient matches exact wind and load weight overrides", () => {
  const safe = classifyCheckpointClient(38, 0, 0, 40000);
  assertEq(safe.risk_level, "High", "40k at 38 mph level");
  assertEq(safe.load_override, false, "40k at 38 mph override");

  const escalated = classifyCheckpointClient(38, 0, 0, 40001);
  assertEq(escalated.risk_level, "Severe", "40001 at 38 mph level");
  assertEq(escalated.load_override, true, "40001 at 38 mph override");

  const noTravel = classifyCheckpointClient(45, 0, 0, 30001);
  assertEq(noTravel.risk_level, "No Travel", "30001 at 45 mph level");
  assertEq(noTravel.load_override, true, "30001 at 45 mph override");

  // Snow > 3.0 already sets No Travel so load_override remains false
  const snowNoTravel = classifyCheckpointClient(45, 0, 3.5, 35000);
  assertEq(snowNoTravel.risk_level, "No Travel", "snow No Travel level");
  assertEq(snowNoTravel.load_override, false, "snow No Travel override");
});

runTest("recalculateAnalysisForWeight re-ranks routes cleanly when load increases", () => {
  const base: AnalyzeResponse = {
    origin: { name: "A", lat: 40, lon: -105 },
    destination: { name: "B", lat: 41, lon: -103 },
    departure_time_utc: "2026-12-10T18:00:00Z",
    load_weight_lb: 20000,
    interval_miles: 25,
    all_routes_hazardous: false,
    heatmap_grid: {
      base_time_utc: "2026-12-10T18:00:00Z",
      hours_count: 2,
      points: [{ lat: 40.5, lon: -104, wind: [20, 48], rain: [0, 0], snow: [0, 0] }],
    },
    routes: [
      {
        id: "route-1",
        name: "Windy Fast",
        provider: "osrm",
        distance_miles: 100,
        duration_seconds: 5000,
        coordinates: [[-105, 40], [-104, 40.5], [-103, 41]],
        rank: 1,
        is_recommended: true,
        recommendation_reason: "",
        summary: {
          miles_by_risk: { Low: 100, Moderate: 0, High: 0, Severe: 0, "No Travel": 0 },
          no_travel_miles: 0,
          severe_miles: 0,
          high_miles: 0,
          weighted_avg_risk: 1,
          max_risk_level: "Low",
          has_no_travel: false,
          no_travel_reasons: [],
        },
        checkpoints: [
          {
            index: 0,
            lat: 40,
            lon: -105,
            mile_marker: 0,
            segment_miles: 50,
            eta_seconds: 0,
            eta_utc: "2026-12-10T18:00:00Z",
            wind_mph: 10,
            rain_in_hr: 0,
            snow_in_hr: 0,
            risk_level: "Low",
            risk_score: 1,
            wind_risk: "Low",
            rain_risk: "Low",
            snow_risk: "Low",
            load_override: false,
            reason: "",
          },
          {
            index: 1,
            lat: 41,
            lon: -103,
            mile_marker: 100,
            segment_miles: 50,
            eta_seconds: 5000,
            eta_utc: "2026-12-10T19:23:20Z",
            wind_mph: 48,
            rain_in_hr: 0,
            snow_in_hr: 0,
            risk_level: "Severe",
            risk_score: 4,
            wind_risk: "Severe",
            rain_risk: "Low",
            snow_risk: "Low",
            load_override: false,
            reason: "",
          },
        ],
      },
      {
        id: "route-2",
        name: "Calm Alt",
        provider: "osrm",
        distance_miles: 110,
        duration_seconds: 6000,
        coordinates: [[-105, 40], [-104, 40.2], [-103, 41]],
        rank: 2,
        is_recommended: false,
        recommendation_reason: "",
        summary: {
          miles_by_risk: { Low: 110, Moderate: 0, High: 0, Severe: 0, "No Travel": 0 },
          no_travel_miles: 0,
          severe_miles: 0,
          high_miles: 0,
          weighted_avg_risk: 1,
          max_risk_level: "Low",
          has_no_travel: false,
          no_travel_reasons: [],
        },
        checkpoints: [
          {
            index: 0,
            lat: 40,
            lon: -105,
            mile_marker: 0,
            segment_miles: 110,
            eta_seconds: 0,
            eta_utc: "2026-12-10T18:00:00Z",
            wind_mph: 12,
            rain_in_hr: 0,
            snow_in_hr: 0,
            risk_level: "Low",
            risk_score: 1,
            wind_risk: "Low",
            rain_risk: "Low",
            snow_risk: "Low",
            load_override: false,
            reason: "",
          },
        ],
      },
    ],
  };

  const heavy = recalculateAnalysisForWeight(base, 35000);
  assertEq(heavy.routes[0].id, "route-2", "recommended route after 35k override");
  assertEq(heavy.routes[1].summary.has_no_travel, true, "windy route flagged No Travel");

  const palette = {
    Low: { color: "#10b981" },
    Moderate: { color: "#f59e0b" },
    High: { color: "#f97316" },
    Severe: { color: "#ef4444" },
    "No Travel": { color: "#e11d48" },
  };
  const lines = buildSegmentedRouteGeoJson(heavy.routes, "route-2", null, palette);
  assertEq(lines.features.length, 1, "segmented lines count");
  const heat = buildHeatmapGeoJson(heavy.heatmap_grid, 1, "combined", 35000);
  assertEq(heat.features[0].properties?.intensity, 1, "heatmap intensity at No Travel");
});
