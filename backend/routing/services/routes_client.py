import math
import requests
from django.conf import settings
from django.core.cache import cache

ORS_URL = "https://api.openrouteservice.org/v2/directions/driving-hgv/geojson"
OSRM_URL = "https://router.project-osrm.org/route/v1/driving"
METERS_TO_MILES = 0.00062137119


class RoutingServiceError(Exception):
    pass


def _via_waypoints(origin: dict, dest: dict) -> list[tuple[float, float]]:
    mid_lat = (origin["lat"] + dest["lat"]) / 2.0
    mid_lon = (origin["lon"] + dest["lon"]) / 2.0
    dlat = dest["lat"] - origin["lat"]
    dlon = dest["lon"] - origin["lon"]
    span = math.hypot(dlat, dlon) or 1.0
    # Perpendicular offsets (~8% of trip span) to discover alternate highway corridors
    offset = max(0.25, min(2.2, span * 0.08))
    perp_lat = -dlon / span
    perp_lon = dlat / span
    return [
        (mid_lat + perp_lat * offset, mid_lon + perp_lon * offset),
        (mid_lat - perp_lat * offset, mid_lon - perp_lon * offset),
    ]


def _is_distinct(candidate: dict, existing: list[dict]) -> bool:
    c_coords = candidate["coordinates"]
    c_mid = c_coords[len(c_coords) // 2]
    for route in existing:
        e_coords = route["coordinates"]
        e_mid = e_coords[len(e_coords) // 2]
        mid_diff = math.hypot(c_mid[0] - e_mid[0], c_mid[1] - e_mid[1])
        dist_diff = abs(candidate["distance_miles"] - route["distance_miles"])
        if mid_diff < 0.08 and dist_diff < 3.0:
            return False
    return True


def _parse_ors(data: dict) -> list[dict]:
    routes = []
    for idx, feat in enumerate(data.get("features", [])):
        props = feat.get("properties", {})
        summary = props.get("summary", {})
        segments = props.get("segments", [])
        name = f"Truck Route {idx + 1}"
        if segments and segments[0].get("steps"):
            step_names = [
                s.get("name", "") for s in segments[0]["steps"] if s.get("name") not in ("", "-")
            ]
            if step_names:
                name = f"via {step_names[0]}"
        routes.append(
            {
                "id": f"route-{idx + 1}",
                "name": name,
                "provider": "openrouteservice",
                "distance_miles": round(float(summary.get("distance", 0.0)) * METERS_TO_MILES, 2),
                "duration_seconds": round(float(summary.get("duration", 0.0))),
                "coordinates": feat["geometry"]["coordinates"],
            }
        )
    return routes


def _fetch_ors(origin: dict, dest: dict) -> list[dict]:
    api_key = getattr(settings, "ORS_API_KEY", "")
    if not api_key:
        return []
    body = {
        "coordinates": [[origin["lon"], origin["lat"]], [dest["lon"], dest["lat"]]],
        "alternative_routes": {"target_count": 3, "share_factor": 0.6, "weight_factor": 1.6},
    }
    try:
        resp = requests.post(
            ORS_URL,
            json=body,
            headers={"Authorization": api_key, "Content-Type": "application/json"},
            timeout=settings.HTTP_TIMEOUT_SECONDS,
        )
        if resp.status_code != 200:
            return []
        return _parse_ors(resp.json())
    except requests.RequestException:
        return []


def _fetch_osrm_raw(points: list[tuple[float, float]], alternatives: int = 3) -> list[dict]:
    coords_str = ";".join(f"{lon:.5f},{lat:.5f}" for lat, lon in points)
    url = f"{OSRM_URL}/{coords_str}"
    params = {
        "alternatives": alternatives if len(points) == 2 else "false",
        "overview": "full",
        "geometries": "geojson",
        "steps": "false",
    }
    resp = requests.get(url, params=params, timeout=settings.HTTP_TIMEOUT_SECONDS)
    resp.raise_for_status()
    data = resp.json()
    if data.get("code") != "Ok":
        return []
    results = []
    for idx, r in enumerate(data.get("routes", [])):
        leg_names = [leg.get("summary", "") for leg in r.get("legs", []) if leg.get("summary")]
        name = f"via {leg_names[0]}" if leg_names else f"Corridor {idx + 1}"
        results.append(
            {
                "id": f"route-{idx + 1}",
                "name": name,
                "provider": "osrm",
                "distance_miles": round(float(r["distance"]) * METERS_TO_MILES, 2),
                "duration_seconds": round(float(r["duration"])),
                "coordinates": r["geometry"]["coordinates"],
            }
        )
    return results


def fetch_routes(origin: dict, dest: dict) -> list[dict]:
    cache_key = f"routes:{origin['lat']:.3f},{origin['lon']:.3f}:{dest['lat']:.3f},{dest['lon']:.3f}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    routes = _fetch_ors(origin, dest)
    if len(routes) < 3:
        try:
            osrm_routes = _fetch_osrm_raw(
                [(origin["lat"], origin["lon"]), (dest["lat"], dest["lon"])],
                alternatives=3,
            )
            for candidate in osrm_routes:
                if len(routes) >= 3:
                    break
                if _is_distinct(candidate, routes):
                    routes.append(candidate)
        except requests.RequestException as exc:
            if not routes:
                raise RoutingServiceError(f"Routing service unavailable: {exc}") from exc

    if 0 < len(routes) < 3:
        for via_lat, via_lon in _via_waypoints(origin, dest):
            if len(routes) >= 3:
                break
            try:
                via_routes = _fetch_osrm_raw(
                    [(origin["lat"], origin["lon"]), (via_lat, via_lon), (dest["lat"], dest["lon"])],
                    alternatives=1,
                )
                for candidate in via_routes:
                    if _is_distinct(candidate, routes):
                        routes.append(candidate)
                        break
            except requests.RequestException:
                continue

    if not routes:
        raise RoutingServiceError("No drivable route found between origin and destination.")

    for idx, r in enumerate(routes[:3], start=1):
        r["id"] = f"route-{idx}"
        if r["name"].startswith("Corridor ") or any(
            other is not r and other["name"] == r["name"] for other in routes[:3]
        ):
            r["name"] = f"Route {idx} ({'Direct' if idx == 1 else f'Alt {idx - 1}'})"
    final_routes = routes[:3]
    cache.set(cache_key, final_routes, 600)
    return final_routes
