import math
from datetime import datetime, timedelta, timezone
from .weather_client import sample_hourly_weather


def _point_near_corridor(
    lat: float,
    lon: float,
    route_samples: list[tuple[float, float]],
    threshold_deg: float,
) -> bool:
    for r_lat, r_lon in route_samples:
        if math.hypot(lat - r_lat, lon - r_lon) <= threshold_deg:
            return True
    return False


def build_corridor_grid_coords(routes: list[dict], max_points: int = 36) -> list[tuple[float, float]]:
    all_pts = [
        (pt[1], pt[0])
        for route in routes
        for pt in route.get("coordinates", [])[:: max(1, len(route.get("coordinates", [])) // 40)]
    ]
    if not all_pts:
        return []

    min_lat = min(p[0] for p in all_pts) - 0.35
    max_lat = max(p[0] for p in all_pts) + 0.35
    min_lon = min(p[1] for p in all_pts) - 0.35
    max_lon = max(p[1] for p in all_pts) + 0.35

    rows, cols = 7, 7
    lat_step = (max_lat - min_lat) / max(1, rows - 1)
    lon_step = (max_lon - min_lon) / max(1, cols - 1)
    threshold = max(0.6, max(lat_step, lon_step) * 1.15)

    selected: list[tuple[float, float]] = []
    seen: set[tuple[float, float]] = set()
    for r in range(rows):
        for c in range(cols):
            lat = round(min_lat + r * lat_step, 2)
            lon = round(min_lon + c * lon_step, 2)
            pt = (lat, lon)
            if pt not in seen and _point_near_corridor(lat, lon, all_pts, threshold):
                seen.add(pt)
                selected.append(pt)

    if not selected:
        selected = [(round((min_lat + max_lat) / 2, 2), round((min_lon + max_lon) / 2, 2))]
    if len(selected) > max_points:
        step = len(selected) / max_points
        selected = [selected[int(i * step)] for i in range(max_points)]
    return selected


def build_heatmap_payload(
    grid_coords: list[tuple[float, float]],
    weather_map: dict[tuple[float, float], dict],
    departure_utc: datetime,
    hours_count: int = 49,
) -> dict:
    dep = departure_utc.astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0)
    points_payload = []

    for lat, lon in grid_coords:
        series = weather_map.get((round(lat, 2), round(lon, 2)), {})
        times = series.get("time", [])
        time_index = {t: i for i, t in enumerate(times)}
        wind_arr: list[float] = []
        wind_dir_arr: list[float] = []
        rain_arr: list[float] = []
        snow_arr: list[float] = []
        for offset in range(hours_count):
            wx = sample_hourly_weather(series, dep + timedelta(hours=offset), time_index=time_index)
            wind_arr.append(wx["wind_mph"])
            wind_dir_arr.append(wx["wind_dir_deg"])
            rain_arr.append(wx["rain_in_hr"])
            snow_arr.append(wx["snow_in_hr"])
        points_payload.append(
            {
                "lat": lat,
                "lon": lon,
                "wind": wind_arr,
                "wind_dir": wind_dir_arr,
                "rain": rain_arr,
                "snow": snow_arr,
            }
        )

    return {
        "base_time_utc": dep.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "hours_count": hours_count,
        "points": points_payload,
    }
