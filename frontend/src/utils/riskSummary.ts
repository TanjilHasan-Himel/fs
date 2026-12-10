import { RISK_LEVELS, RISK_SCORE } from "../theme/riskPalette";
import type {
  AnalyzeResponse,
  Checkpoint,
  RiskLevel,
  RouteOption,
  RouteSummary,
} from "../types/routing";
import { classifyCheckpointClient } from "./recalculateRisk";

export function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return hrs > 0 ? `${hrs}h ${String(rem).padStart(2, "0")}m` : `${rem}m`;
}

function summarizeRoute(checkpoints: Checkpoint[]): RouteSummary {
  const milesByRisk = Object.fromEntries(
    RISK_LEVELS.map((l) => [l, 0])
  ) as Record<RiskLevel, number>;
  let weightedSum = 0;
  let totalSeg = 0;
  let maxLvl: RiskLevel = "Low";
  const noTravelReasons: string[] = [];

  for (const cp of checkpoints) {
    milesByRisk[cp.risk_level] += cp.segment_miles;
    weightedSum += cp.risk_score * cp.segment_miles;
    totalSeg += cp.segment_miles;
    if (RISK_SCORE[cp.risk_level] > RISK_SCORE[maxLvl]) maxLvl = cp.risk_level;
    if (cp.risk_level === "No Travel" && cp.reason && !noTravelReasons.includes(cp.reason)) {
      noTravelReasons.push(cp.reason);
    }
  }

  const noTravelMiles = Number(milesByRisk["No Travel"].toFixed(2));
  return {
    miles_by_risk: Object.fromEntries(
      Object.entries(milesByRisk).map(([k, v]) => [k, Number(v.toFixed(2))])
    ) as Record<RiskLevel, number>,
    no_travel_miles: noTravelMiles,
    severe_miles: Number(milesByRisk.Severe.toFixed(2)),
    high_miles: Number(milesByRisk.High.toFixed(2)),
    weighted_avg_risk: Number((totalSeg > 0 ? weightedSum / totalSeg : 1).toFixed(3)),
    max_risk_level: maxLvl,
    has_no_travel: noTravelMiles > 0,
    no_travel_reasons: noTravelReasons,
  };
}

export function recalculateAnalysisForWeight(
  analysis: AnalyzeResponse,
  loadWeightLb: number
): AnalyzeResponse {
  const safeWeight = Number.isFinite(loadWeightLb) ? loadWeightLb : 0;
  const updated: RouteOption[] = analysis.routes.map((route) => {
    const checkpoints = route.checkpoints.map((cp) => ({
      ...cp,
      ...classifyCheckpointClient(cp.wind_mph, cp.rain_in_hr, cp.snow_in_hr, safeWeight),
    }));
    return { ...route, checkpoints, summary: summarizeRoute(checkpoints) };
  });

  updated.sort((a, b) => {
    const aNt = a.summary.has_no_travel ? 1 : 0;
    const bNt = b.summary.has_no_travel ? 1 : 0;
    if (aNt !== bNt) return aNt - bNt;
    if (a.summary.severe_miles !== b.summary.severe_miles) {
      return a.summary.severe_miles - b.summary.severe_miles;
    }
    if (a.summary.high_miles !== b.summary.high_miles) {
      return a.summary.high_miles - b.summary.high_miles;
    }
    if (a.summary.weighted_avg_risk !== b.summary.weighted_avg_risk) {
      return a.summary.weighted_avg_risk - b.summary.weighted_avg_risk;
    }
    return a.duration_seconds - b.duration_seconds;
  });

  const anyOtherNoTravel = updated.slice(1).some((r) => r.summary.has_no_travel);
  const routes = updated.map((r, idx) => {
    const dur = formatDuration(r.duration_seconds);
    const reason = r.summary.has_no_travel
      ? `No Travel hazard (${r.summary.no_travel_miles} mi) • ${dur}`
      : [
          idx === 0 && anyOtherNoTravel ? "Avoids No Travel" : null,
          `${r.summary.severe_miles} Severe mi`,
          `Avg risk ${r.summary.weighted_avg_risk.toFixed(2)}`,
          dur,
        ]
          .filter(Boolean)
          .join(" • ");
    return { ...r, rank: idx + 1, is_recommended: idx === 0, recommendation_reason: reason };
  });

  return {
    ...analysis,
    load_weight_lb: safeWeight,
    all_routes_hazardous: routes.every((r) => r.summary.has_no_travel),
    routes,
  };
}
