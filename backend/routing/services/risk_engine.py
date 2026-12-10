from typing import Literal

RiskLevel = Literal["Low", "Moderate", "High", "Severe", "No Travel"]

RISK_ORDER: tuple[RiskLevel, ...] = (
    "Low",
    "Moderate",
    "High",
    "Severe",
    "No Travel",
)
RISK_SCORES: dict[RiskLevel, int] = {
    "Low": 1,
    "Moderate": 2,
    "High": 3,
    "Severe": 4,
    "No Travel": 5,
}


def classify_wind(wind_mph: float) -> RiskLevel:
    if wind_mph >= 55.0:
        return "No Travel"
    if wind_mph >= 45.0:
        return "Severe"
    if wind_mph >= 35.0:
        return "High"
    if wind_mph >= 25.0:
        return "Moderate"
    return "Low"


def classify_rain(rain_in_hr: float) -> RiskLevel:
    if rain_in_hr > 1.00:
        return "No Travel"
    if rain_in_hr >= 0.50:
        return "Severe"
    if rain_in_hr >= 0.25:
        return "High"
    if rain_in_hr >= 0.10:
        return "Moderate"
    return "Low"


def classify_snow(snow_in_hr: float) -> RiskLevel:
    if snow_in_hr > 3.0:
        return "No Travel"
    if snow_in_hr >= 2.0:
        return "Severe"
    if snow_in_hr >= 1.0:
        return "High"
    if snow_in_hr >= 0.5:
        return "Moderate"
    return "Low"


def _max_risk(*levels: RiskLevel) -> RiskLevel:
    return max(levels, key=lambda lvl: RISK_SCORES[lvl])


def classify_checkpoint(
    wind_mph: float,
    rain_in_hr: float,
    snow_in_hr: float,
    load_weight_lb: float,
) -> dict:
    wind_risk = classify_wind(wind_mph)
    rain_risk = classify_rain(rain_in_hr)
    snow_risk = classify_snow(snow_in_hr)
    base_risk = _max_risk(wind_risk, rain_risk, snow_risk)

    load_override = False
    final_risk = base_risk
    reasons: list[str] = []

    if wind_mph >= 55.0:
        final_risk = "No Travel"
        reasons.append(f"Wind {wind_mph:.1f} mph (>=55 mph) -> No Travel")
    elif 45.0 <= wind_mph < 55.0 and load_weight_lb > 30000:
        if RISK_SCORES["No Travel"] > RISK_SCORES[final_risk]:
            final_risk = "No Travel"
            load_override = True
        reasons.append(
            f"Wind {wind_mph:.1f} mph + {load_weight_lb:,.0f} lb (>30,000 lb) -> No Travel"
        )
    elif 35.0 <= wind_mph < 45.0 and load_weight_lb > 40000:
        if RISK_SCORES["Severe"] > RISK_SCORES[final_risk]:
            final_risk = "Severe"
            load_override = True
        reasons.append(
            f"Wind {wind_mph:.1f} mph + {load_weight_lb:,.0f} lb (>40,000 lb) -> Severe"
        )

    if rain_risk in ("High", "Severe", "No Travel"):
        reasons.append(f"Rain {rain_in_hr:.2f} in/hr ({rain_risk})")
    if snow_risk in ("High", "Severe", "No Travel"):
        reasons.append(f"Snow {snow_in_hr:.2f} in/hr ({snow_risk})")
    if not reasons:
        if final_risk == "Moderate":
            reasons.append(
                f"Moderate conditions (Wind {wind_mph:.1f} mph, Rain {rain_in_hr:.2f} in/hr, Snow {snow_in_hr:.2f} in/hr)"
            )
        else:
            reasons.append("Clear conditions within safe thresholds")

    return {
        "risk_level": final_risk,
        "risk_score": RISK_SCORES[final_risk],
        "wind_risk": wind_risk,
        "rain_risk": rain_risk,
        "snow_risk": snow_risk,
        "load_override": load_override,
        "reason": "; ".join(reasons),
    }
