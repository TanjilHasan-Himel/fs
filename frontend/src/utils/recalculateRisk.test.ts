import { describe, expect, it } from "vitest";
import { classifyCheckpointClient, recalculateAnalysisForWeight } from "./recalculateRisk";
import { buildCheckpointsGeoJson, buildHeatmapGeoJson, buildSegmentedRouteGeoJson } from "./mapGeometry";
import { computeContinuousRiskScore, sampleHeatmapColor } from "./weatherFieldCanvas";
import type { AnalyzeResponse } from "../types/routing";

describe("classifyCheckpointClient (mirrors backend test_risk_engine.py)", () => {
  it.each([
    [0.0, "Low"],
    [24.99, "Low"],
    [25.0, "Moderate"],
    [34.99, "Moderate"],
    [35.0, "High"],
    [44.99, "High"],
    [45.0, "Severe"],
    [54.99, "Severe"],
    [55.0, "No Travel"],
    [72.0, "No Travel"],
  ] as const)("wind %s mph -> %s", (wind, expected) => {
    const res = classifyCheckpointClient(wind, 0, 0, 20000);
    expect(res.wind_risk).toBe(expected);
    expect(res.risk_level).toBe(expected);
  });

  it.each([
    [0.0, "Low"],
    [0.09, "Low"],
    [0.1, "Moderate"],
    [0.24, "Moderate"],
    [0.25, "High"],
    [0.49, "High"],
    [0.5, "Severe"],
    [1.0, "Severe"],
    [1.01, "No Travel"],
  ] as const)("rain %s in/hr -> %s", (rain, expected) => {
    const res = classifyCheckpointClient(5, rain, 0, 20000);
    expect(res.rain_risk).toBe(expected);
    expect(res.risk_level).toBe(expected);
  });

  it.each([
    [0.0, "Low"],
    [0.49, "Low"],
    [0.5, "Moderate"],
    [0.99, "Moderate"],
    [1.0, "High"],
    [1.99, "High"],
    [2.0, "Severe"],
    [3.0, "Severe"],
    [3.01, "No Travel"],
  ] as const)("snow %s in/hr -> %s", (snow, expected) => {
    const res = classifyCheckpointClient(5, 0, snow, 20000);
    expect(res.snow_risk).toBe(expected);
    expect(res.risk_level).toBe(expected);
  });

  it("applies >30,000 lb override at 45-54 mph", () => {
    const atLimit = classifyCheckpointClient(45, 0, 0, 30000);
    expect(atLimit.risk_level).toBe("Severe");
    expect(atLimit.load_override).toBe(false);

    const overLimit = classifyCheckpointClient(45, 0, 0, 30001);
    expect(overLimit.risk_level).toBe("No Travel");
    expect(overLimit.load_override).toBe(true);
  });

  it("applies >40,000 lb override at 35-44 mph", () => {
    const atLimit = classifyCheckpointClient(38, 0, 0, 40000);
    expect(atLimit.risk_level).toBe("High");
    expect(atLimit.load_override).toBe(false);

    const overLimit = classifyCheckpointClient(38, 0, 0, 40001);
    expect(overLimit.risk_level).toBe("Severe");
    expect(overLimit.load_override).toBe(true);
  });

  it("does not downgrade snow No Travel or falsely mark load_override", () => {
    const res = classifyCheckpointClient(45, 0, 3.5, 45000);
    expect(res.risk_level).toBe("No Travel");
    expect(res.load_override).toBe(false);
  });
});

describe("recalculateAnalysisForWeight & mapGeometry", () => {
  it("re-ranks routes when load weight escalates wind risk to No Travel", () => {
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
    expect(heavy.routes[0].id).toBe("route-2");
    expect(heavy.routes[1].summary.has_no_travel).toBe(true);

    const palette = {
      Low: { color: "#10b981" },
      Moderate: { color: "#f59e0b" },
      High: { color: "#f97316" },
      Severe: { color: "#ef4444" },
      "No Travel": { color: "#e11d48" },
    };
    const lines = buildSegmentedRouteGeoJson(heavy.routes, "route-2", null, palette);
    expect(lines.features).toHaveLength(1);
    const cps = buildCheckpointsGeoJson(heavy.routes, "route-2", palette);
    expect(cps.features).toHaveLength(3);
    expect(cps.features[cps.features.length - 1].properties?.routeId).toBe("route-2");
    const heat = buildHeatmapGeoJson(heavy.heatmap_grid, 1, "combined", 35000);
    expect(heat.features[0].properties?.intensity).toBe(1);
  });

  it("produces visible continuous heatmap colors across metrics and load overrides", () => {
    expect(computeContinuousRiskScore(5, 0, 0, 20000)).toBeLessThan(1.4);
    expect(computeContinuousRiskScore(20, 0, 0, 20000)).toBeGreaterThan(1.6);
    expect(computeContinuousRiskScore(20, 0, 0, 20000)).toBeLessThan(2.0);
    expect(computeContinuousRiskScore(46, 0, 0, 35000)).toBe(5.0);

    const calmRisk = sampleHeatmapColor("combined", 10, 0, 0, 20000);
    const stormRisk = sampleHeatmapColor("combined", 46, 0, 0, 35000);
    const dryRain = sampleHeatmapColor("rain", 10, 0, 0, 20000);
    const activeSnow = sampleHeatmapColor("snow", 10, 0, 0.25, 20000);

    expect(calmRisk[3]).toBeGreaterThanOrEqual(180);
    expect(stormRisk).toEqual([185, 28, 28, 250]);
    expect(dryRain[3]).toBeGreaterThanOrEqual(90);
    expect(activeSnow[3]).toBeGreaterThanOrEqual(185);
  });
});
