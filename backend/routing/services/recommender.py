from .risk_engine import RISK_ORDER, RISK_SCORES


def summarize_route(route: dict) -> dict:
    checkpoints = route.get("checkpoints", [])
    miles_by_risk = {level: 0.0 for level in RISK_ORDER}
    weighted_sum = 0.0
    total_seg_miles = 0.0
    max_level = "Low"
    no_travel_reasons: list[str] = []

    for cp in checkpoints:
        seg = float(cp.get("segment_miles", 0.0))
        level = cp["risk_level"]
        miles_by_risk[level] += seg
        weighted_sum += cp["risk_score"] * seg
        total_seg_miles += seg
        if RISK_SCORES[level] > RISK_SCORES[max_level]:
            max_level = level
        if level == "No Travel" and cp.get("reason") and cp["reason"] not in no_travel_reasons:
            no_travel_reasons.append(cp["reason"])

    avg_risk = weighted_sum / total_seg_miles if total_seg_miles > 0 else 1.0
    no_travel_miles = round(miles_by_risk["No Travel"], 2)
    severe_miles = round(miles_by_risk["Severe"], 2)
    high_miles = round(miles_by_risk["High"], 2)

    return {
        "miles_by_risk": {k: round(v, 2) for k, v in miles_by_risk.items()},
        "no_travel_miles": no_travel_miles,
        "severe_miles": severe_miles,
        "high_miles": high_miles,
        "weighted_avg_risk": round(avg_risk, 3),
        "max_risk_level": max_level,
        "has_no_travel": no_travel_miles > 0,
        "no_travel_reasons": no_travel_reasons,
    }


def _format_duration(seconds: float) -> str:
    mins = round(seconds / 60)
    hrs, rem = divmod(mins, 60)
    return f"{hrs}h {rem:02d}m" if hrs else f"{rem}m"


def _build_reason(route: dict, rank: int, any_other_no_travel: bool) -> str:
    s = route["summary"]
    dur = _format_duration(route["duration_seconds"])
    if s["has_no_travel"]:
        return f"No Travel hazard ({s['no_travel_miles']} mi) • {dur}"
    parts = []
    if rank == 1 and any_other_no_travel:
        parts.append("Avoids No Travel")
    parts.append(f"{s['severe_miles']:g} Severe mi")
    parts.append(f"Avg risk {s['weighted_avg_risk']:.2f}")
    parts.append(dur)
    return " • ".join(parts)


def rank_routes(routes: list[dict]) -> list[dict]:
    enriched = []
    for route in routes:
        item = dict(route)
        item["summary"] = summarize_route(item)
        enriched.append(item)

    enriched.sort(
        key=lambda r: (
            1 if r["summary"]["has_no_travel"] else 0,
            r["summary"]["severe_miles"],
            r["summary"]["high_miles"],
            r["summary"]["weighted_avg_risk"],
            r["duration_seconds"],
        )
    )

    any_other_no_travel = any(r["summary"]["has_no_travel"] for r in enriched[1:])
    for idx, route in enumerate(enriched, start=1):
        route["rank"] = idx
        route["is_recommended"] = idx == 1
        route["recommendation_reason"] = _build_reason(route, idx, any_other_no_travel)

    return enriched
