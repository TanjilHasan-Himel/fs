import hashlib
import logging
import re
import requests
from django.core.cache import cache
from .http_client import safe_get

logger = logging.getLogger(__name__)
GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"

US_STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas",
    "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
    "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho",
    "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland",
    "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi",
    "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina",
    "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah",
    "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia",
    "WI": "Wisconsin", "WY": "Wyoming", "DC": "District of Columbia",
}


class GeocodingError(Exception):
    pass


def _format_place(item: dict) -> dict:
    parts = [item.get("name", "")]
    if item.get("admin1"):
        parts.append(item["admin1"])
    if item.get("country_code"):
        parts.append(item["country_code"])
    return {
        "name": ", ".join(p for p in parts if p),
        "lat": float(item["latitude"]),
        "lon": float(item["longitude"]),
        "admin1": item.get("admin1", ""),
        "country_code": item.get("country_code", ""),
    }


def _query_open_meteo(name: str, count: int) -> list[dict]:
    resp = safe_get(
        GEOCODE_URL,
        params={"name": name, "count": count, "language": "en", "format": "json"},
    )
    resp.raise_for_status()
    return resp.json().get("results") or []


def suggest_places(query: str, limit: int = 6) -> list[dict]:
    cleaned = query.strip()
    if len(cleaned) < 2:
        return []
    digest = hashlib.sha256(f"{cleaned.lower()}:{limit}".encode()).hexdigest()[:16]
    cache_key = f"geo_{digest}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    city_part = cleaned.split(",")[0].strip()
    hint_part = cleaned.split(",")[1].strip() if "," in cleaned else ""
    state_full = US_STATES.get(hint_part.upper(), hint_part).lower()

    try:
        if hint_part and city_part:
            raw = _query_open_meteo(city_part, max(limit, 10))
        else:
            raw = _query_open_meteo(cleaned, limit)
    except requests.RequestException as exc:
        logger.warning("Open-Meteo geocoding failed: %s", exc)
        raise GeocodingError("Location lookup service is temporarily unavailable.") from exc

    formatted = [_format_place(r) for r in raw]
    if state_full:
        formatted.sort(
            key=lambda p: (
                0 if state_full in p["admin1"].lower() or state_full == p["country_code"].lower() else 1
            )
        )
    results = formatted[:limit]
    cache.set(cache_key, results, 600)
    return results


COORD_RE = re.compile(
    r"^(?:My Location\s*\()?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?$",
    re.IGNORECASE,
)


def _parse_direct_coords(query: str) -> dict | None:
    match = COORD_RE.match(query.strip())
    if not match:
        return None
    lat, lon = float(match.group(1)), float(match.group(2))
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
        raise GeocodingError("Coordinates out of valid latitude/longitude range.")
    return {
        "name": f"My Location ({lat:.4f}, {lon:.4f})",
        "lat": round(lat, 5),
        "lon": round(lon, 5),
        "admin1": "",
        "country_code": "",
    }


def geocode_place(query: str) -> dict:
    direct = _parse_direct_coords(query)
    if direct is not None:
        return direct
    matches = suggest_places(query, limit=5)
    if not matches:
        raise GeocodingError(f"Could not find location '{query}'.")
    return matches[0]
