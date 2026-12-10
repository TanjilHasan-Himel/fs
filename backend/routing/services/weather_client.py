from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import logging
import requests
from django.core.cache import cache
from .http_client import safe_get

logger = logging.getLogger(__name__)
OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
BATCH_SIZE = 40
MAX_POINTS_PER_REQUEST = 400


class WeatherServiceError(Exception):
    pass


def _dedup_points(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    seen: set[tuple[float, float]] = set()
    unique: list[tuple[float, float]] = []
    for lat, lon in points:
        key = (round(lat, 2), round(lon, 2))
        if key not in seen:
            seen.add(key)
            unique.append(key)
    return unique


def _fetch_batch(batch: list[tuple[float, float]], forecast_days: int) -> dict[tuple[float, float], dict]:
    lats = ",".join(f"{p[0]:.2f}" for p in batch)
    lons = ",".join(f"{p[1]:.2f}" for p in batch)
    resp = safe_get(
        OPEN_METEO_FORECAST_URL,
        params={
            "latitude": lats,
            "longitude": lons,
            "hourly": "wind_speed_10m,wind_direction_10m,rain,snowfall",
            "wind_speed_unit": "mph",
            "precipitation_unit": "inch",
            "timezone": "UTC",
            "forecast_days": forecast_days,
        },
    )
    resp.raise_for_status()
    payload = resp.json()
    if isinstance(payload, dict) and payload.get("error"):
        raise WeatherServiceError("Weather forecast service returned an error.")
    items = payload if isinstance(payload, list) else [payload]

    result: dict[tuple[float, float], dict] = {}
    for pt, item in zip(batch, items):
        hourly = item.get("hourly")
        if not isinstance(hourly, dict) or not hourly.get("time"):
            raise WeatherServiceError("Weather forecast payload is missing hourly data.")
        result[pt] = {
            "time": hourly.get("time", []),
            "wind_speed_10m": hourly.get("wind_speed_10m", []),
            "wind_direction_10m": hourly.get("wind_direction_10m", []),
            "rain": hourly.get("rain", []),
            "snowfall": hourly.get("snowfall", []),
        }
    return result


def fetch_weather_for_points(
    points: list[tuple[float, float]],
    departure_utc: datetime,
) -> dict[tuple[float, float], dict]:
    unique = _dedup_points(points)
    if not unique:
        return {}
    if len(unique) > MAX_POINTS_PER_REQUEST:
        step = max(1, len(unique) // MAX_POINTS_PER_REQUEST)
        unique = unique[::step][:MAX_POINTS_PER_REQUEST]

    now_utc = datetime.now(timezone.utc)
    days_ahead = max(5, min(16, (departure_utc.astimezone(timezone.utc) - now_utc).days + 4))
    date_tag = departure_utc.astimezone(timezone.utc).strftime("%Y%m%d%H")

    results: dict[tuple[float, float], dict] = {}
    missing: list[tuple[float, float]] = []
    for pt in unique:
        cached = cache.get(f"wx_{date_tag}_{pt[0]:.2f}_{pt[1]:.2f}")
        if cached is not None:
            results[pt] = cached
        else:
            missing.append(pt)

    batches = [missing[i : i + BATCH_SIZE] for i in range(0, len(missing), BATCH_SIZE)]
    try:
        if len(batches) <= 1:
            fetched_list = [_fetch_batch(b, days_ahead) for b in batches]
        else:
            with ThreadPoolExecutor(max_workers=4) as pool:
                fetched_list = list(pool.map(lambda b: _fetch_batch(b, days_ahead), batches))
    except requests.RequestException as exc:
        logger.warning("Open-Meteo weather fetch failed: %s", exc)
        raise WeatherServiceError("Weather forecast service is temporarily unavailable.") from exc

    for fetched in fetched_list:
        for pt, series in fetched.items():
            cache.set(f"wx_{date_tag}_{pt[0]:.2f}_{pt[1]:.2f}", series, 600)
            results[pt] = series

    return results


def sample_hourly_weather(
    series: dict,
    target_utc: datetime,
    time_index: dict[str, int] | None = None,
) -> dict:
    times = series.get("time", [])
    if not times:
        return {"wind_mph": 0.0, "rain_in_hr": 0.0, "snow_in_hr": 0.0}

    target_key = target_utc.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:00")
    if time_index is not None:
        idx = time_index.get(target_key)
        if idx is None:
            idx = 0 if target_key < times[0] else len(times) - 1
    else:
        try:
            idx = times.index(target_key)
        except ValueError:
            idx = 0 if target_key < times[0] else len(times) - 1

    def _val(field: str, default: float = 0.0) -> float:
        arr = series.get(field, [])
        if idx < len(arr) and arr[idx] is not None:
            return round(float(arr[idx]), 2)
        return default

    return {
        "wind_mph": _val("wind_speed_10m"),
        "wind_dir_deg": _val("wind_direction_10m", 270.0),
        "rain_in_hr": _val("rain"),
        "snow_in_hr": _val("snowfall"),
    }
