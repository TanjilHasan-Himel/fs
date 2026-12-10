import { RISK_SCORE } from "../theme/riskPalette";
import type { Checkpoint, RiskLevel } from "../types/routing";

export function classifyWind(w: number): RiskLevel {
  if (w >= 55) return "No Travel";
  if (w >= 45) return "Severe";
  if (w >= 35) return "High";
  if (w >= 25) return "Moderate";
  return "Low";
}

export function classifyRain(r: number): RiskLevel {
  if (r > 1.0) return "No Travel";
  if (r >= 0.5) return "Severe";
  if (r >= 0.25) return "High";
  if (r >= 0.1) return "Moderate";
  return "Low";
}

export function classifySnow(s: number): RiskLevel {
  if (s > 3.0) return "No Travel";
  if (s >= 2.0) return "Severe";
  if (s >= 1.0) return "High";
  if (s >= 0.5) return "Moderate";
  return "Low";
}

function maxRisk(...levels: RiskLevel[]): RiskLevel {
  return levels.reduce((best, lvl) =>
    RISK_SCORE[lvl] > RISK_SCORE[best] ? lvl : best
  );
}

export function getRiskScoreClient(
  wind: number,
  rain: number,
  snow: number,
  loadWeightLb: number
): number {
  let score = Math.max(
    RISK_SCORE[classifyWind(wind)],
    RISK_SCORE[classifyRain(rain)],
    RISK_SCORE[classifySnow(snow)]
  );
  if (wind >= 55) return RISK_SCORE["No Travel"];
  if (wind >= 45 && wind < 55 && loadWeightLb > 30000) {
    score = Math.max(score, RISK_SCORE["No Travel"]);
  } else if (wind >= 35 && wind < 45 && loadWeightLb > 40000) {
    score = Math.max(score, RISK_SCORE.Severe);
  }
  return score;
}

export function classifyCheckpointClient(
  wind: number,
  rain: number,
  snow: number,
  loadWeightLb: number
): Pick<
  Checkpoint,
  "risk_level" | "risk_score" | "wind_risk" | "rain_risk" | "snow_risk" | "load_override" | "reason"
> {
  const windRisk = classifyWind(wind);
  const rainRisk = classifyRain(rain);
  const snowRisk = classifySnow(snow);
  let finalRisk = maxRisk(windRisk, rainRisk, snowRisk);
  let loadOverride = false;
  const reasons: string[] = [];

  if (wind >= 55) {
    finalRisk = "No Travel";
    reasons.push(`Wind ${wind.toFixed(1)} mph (>=55 mph) -> No Travel`);
  } else if (wind >= 45 && wind < 55 && loadWeightLb > 30000) {
    if (RISK_SCORE["No Travel"] > RISK_SCORE[finalRisk]) {
      finalRisk = "No Travel";
      loadOverride = true;
    }
    reasons.push(
      `Wind ${wind.toFixed(1)} mph + ${loadWeightLb.toLocaleString()} lb (>30,000 lb) -> No Travel`
    );
  } else if (wind >= 35 && wind < 45 && loadWeightLb > 40000) {
    if (RISK_SCORE.Severe > RISK_SCORE[finalRisk]) {
      finalRisk = "Severe";
      loadOverride = true;
    }
    reasons.push(
      `Wind ${wind.toFixed(1)} mph + ${loadWeightLb.toLocaleString()} lb (>40,000 lb) -> Severe`
    );
  }

  if (rainRisk === "High" || rainRisk === "Severe" || rainRisk === "No Travel") {
    reasons.push(`Rain ${rain.toFixed(2)} in/hr (${rainRisk})`);
  }
  if (snowRisk === "High" || snowRisk === "Severe" || snowRisk === "No Travel") {
    reasons.push(`Snow ${snow.toFixed(2)} in/hr (${snowRisk})`);
  }
  if (reasons.length === 0) {
    reasons.push(
      finalRisk === "Moderate"
        ? `Moderate conditions (Wind ${wind.toFixed(1)} mph, Rain ${rain.toFixed(2)} in/hr, Snow ${snow.toFixed(2)} in/hr)`
        : "Clear conditions within safe thresholds"
    );
  }

  return {
    risk_level: finalRisk,
    risk_score: RISK_SCORE[finalRisk],
    wind_risk: windRisk,
    rain_risk: rainRisk,
    snow_risk: snowRisk,
    load_override: loadOverride,
    reason: reasons.join("; "),
  };
}

export { recalculateAnalysisForWeight, formatDuration } from "./riskSummary";
