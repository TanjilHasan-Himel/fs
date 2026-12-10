from datetime import datetime, timezone
import requests
from django.conf import settings
from django.core.cache import cache

OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
BATCH_SIZE = 40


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
    resp = requests.get(
        OPEN_METEO_FORECAST_URL,
        params={
            "latitude": lats,
            "longitude": lons,
            "hourly": "wind_speed_10m,rain,snowfall",
            "wind_speed_unit": "mph",
            "precipitation_unit": "inch",
            "timezone": "UTC",
            "forecast_days": forecast_days,
        },
        timeout=settings.HTTP_TIMEOUT_SECONDS,
    )
    resp.raise_for_status()
    payload = resp.json()
    items = payload if isinstance(payload, list) else [payload]

    result: dict[tuple[float, float], dict] = {}
    for pt, item in zip(batch, items):
        hourly = item.get("hourly") or {}
        result[pt] = {
            "time": hourly.get("time", []),
            "wind_speed_10m": hourly.get("wind_speed_10m", []),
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

    now_utc = datetime.now(timezone.utc)
    days_ahead = max(3, min(14, (departure_utc.astimezone(timezone.utc) - now_utc).days + 5))
    date_tag = departure_utc.astimezone(timezone.utc).strftime("%Y%m%d%H")

    results: dict[tuple[float, float], dict] = {}
    missing: list[tuple[float, float]] = []
    for pt in unique:
        cached = cache.get(f"wx:{date_tag}:{pt[0]:.2f},{pt[1]:.2f}")
        if cached is not None:
            results[pt] = cached
        else:
            missing.append(pt)

    for idx in range(0, len(missing), BATCH_SIZE):
        batch = missing[idx : idx + BATCH_SIZE]
        try:
            fetched = _fetch_batch(batch, forecast_days=days_ahead)
        except requests.RequestException as exc:
            raise WeatherServiceError(f"Weather forecast API unavailable: {exc}") from exc
        for pt, series in fetched.items():
            cache.set(f"wx:{date_tag}:{pt[0]:.2f},{pt[1]:.2f}", series, 600)
            results[pt] = series

    return results


def sample_hourly_weather(series: dict, target_utc: datetime) -> dict:
    times = series.get("time", [])
    if not times:
        return {"wind_mph": 0.0, "rain_in_hr": 0.0, "snow_in_hr": 0.0}

    target_key = target_utc.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:00")
    try:
        idx = times.index(target_key)
    except ValueError:
        idx = 0 if target_key < times[0] else len(times) - 1

    def _val(field: str) -> float:
        arr = series.get(field, [])
        if idx < len(arr) and arr[idx] is not None:
            return round(float(arr[idx]), 2)
        return 0.0

    return {
        "wind_mph": _val("wind_speed_10m"),
        "rain_in_hr": _val("rain"),
        "snow_in_hr": _val("snowfall"),
    }
