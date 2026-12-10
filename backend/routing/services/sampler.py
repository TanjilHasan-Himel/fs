import math
from datetime import datetime, timedelta, timezone

EARTH_RADIUS_MILES = 3958.7613


def haversine_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    lat1_r, lon1_r, lat2_r, lon2_r = map(math.radians, (lat1, lon1, lat2, lon2))
    dlat = lat2_r - lat1_r
    dlon = lon2_r - lon1_r
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlon / 2) ** 2
    )
    return 2.0 * EARTH_RADIUS_MILES * math.asin(min(1.0, math.sqrt(a)))


def _interpolate(p1: list[float], p2: list[float], fraction: float) -> tuple[float, float]:
    lon = p1[0] + (p2[0] - p1[0]) * fraction
    lat = p1[1] + (p2[1] - p1[1]) * fraction
    return lat, lon


def _assign_midpoint_segments(checkpoints: list[dict], total_miles: float) -> None:
    count = len(checkpoints)
    if count == 0:
        return
    if count == 1:
        checkpoints[0]["segment_miles"] = round(total_miles, 4)
        return

    for idx, cp in enumerate(checkpoints):
        if idx == 0:
            end_m = (checkpoints[0]["mile_marker"] + checkpoints[1]["mile_marker"]) / 2.0
            start_m = 0.0
        elif idx == count - 1:
            start_m = (checkpoints[idx - 1]["mile_marker"] + cp["mile_marker"]) / 2.0
            end_m = total_miles
        else:
            start_m = (checkpoints[idx - 1]["mile_marker"] + cp["mile_marker"]) / 2.0
            end_m = (cp["mile_marker"] + checkpoints[idx + 1]["mile_marker"]) / 2.0
        cp["segment_miles"] = round(max(0.0, end_m - start_m), 4)


def sample_route_checkpoints(
    coordinates: list[list[float]],
    total_distance_miles: float,
    total_duration_seconds: float,
    departure_utc: datetime,
    interval_miles: int,
) -> list[dict]:
    """Sample polyline every interval_miles and compute cumulative truck ETA."""
    if not coordinates:
        return []
    dep_utc = departure_utc.astimezone(timezone.utc)
    if len(coordinates) == 1 or total_distance_miles <= 0:
        return [
            {
                "index": 0,
                "lat": round(coordinates[0][1], 5),
                "lon": round(coordinates[0][0], 5),
                "mile_marker": 0.0,
                "segment_miles": round(max(0.0, total_distance_miles), 4),
                "eta_seconds": 0,
                "eta_utc": dep_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
        ]

    cum_raw = [0.0]
    for i in range(1, len(coordinates)):
        d = haversine_miles(
            coordinates[i - 1][1],
            coordinates[i - 1][0],
            coordinates[i][1],
            coordinates[i][0],
        )
        cum_raw.append(cum_raw[-1] + d)

    raw_total = cum_raw[-1] or 1.0
    scale = total_distance_miles / raw_total
    cum_miles = [m * scale for m in cum_raw]

    targets: list[float] = [0.0]
    next_mile = float(interval_miles)
    while next_mile < total_distance_miles - 0.25:
        targets.append(next_mile)
        next_mile += float(interval_miles)
    targets.append(total_distance_miles)

    checkpoints: list[dict] = []
    seg_idx = 0
    for idx, target_m in enumerate(targets):
        while seg_idx < len(cum_miles) - 2 and cum_miles[seg_idx + 1] < target_m:
            seg_idx += 1
        span = cum_miles[seg_idx + 1] - cum_miles[seg_idx]
        frac = 0.0 if span <= 1e-9 else (target_m - cum_miles[seg_idx]) / span
        frac = max(0.0, min(1.0, frac))
        lat, lon = _interpolate(coordinates[seg_idx], coordinates[seg_idx + 1], frac)
        ratio = target_m / total_distance_miles
        eta_sec = round(total_duration_seconds * ratio)
        eta_dt = dep_utc + timedelta(seconds=eta_sec)
        checkpoints.append(
            {
                "index": idx,
                "lat": round(lat, 5),
                "lon": round(lon, 5),
                "mile_marker": round(target_m, 2),
                "segment_miles": 0.0,
                "eta_seconds": eta_sec,
                "eta_utc": eta_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
        )

    _assign_midpoint_segments(checkpoints, total_distance_miles)
    return checkpoints
