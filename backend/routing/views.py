from datetime import datetime, timezone
from rest_framework import status
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response

from .serializers import AnalyzeRoutesSerializer
from .services.geocoding import GeocodingError, geocode_place, suggest_places
from .services.heatmap_grid import build_corridor_grid_coords, build_heatmap_payload
from .services.recommender import rank_routes
from .services.risk_engine import classify_checkpoint
from .services.routes_client import RoutingServiceError, fetch_routes
from .services.sampler import sample_route_checkpoints
from .services.weather_client import (
    WeatherServiceError,
    fetch_weather_for_points,
    sample_hourly_weather,
)


@api_view(["GET"])
@throttle_classes([])
def health_view(_request):
    return Response({"status": "ok"})


@api_view(["GET"])
def geocode_view(request):
    query = request.query_params.get("q", "").strip()
    if len(query) < 2:
        return Response({"results": []})
    try:
        results = suggest_places(query, limit=6)
        return Response({"results": results})
    except GeocodingError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)


@api_view(["POST"])
def analyze_routes_view(request):
    serializer = AnalyzeRoutesSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {"error": "Invalid request parameters.", "details": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    data = serializer.validated_data
    departure_utc = data["departure_time"]
    if departure_utc.tzinfo is None:
        departure_utc = departure_utc.replace(tzinfo=timezone.utc)
    else:
        departure_utc = departure_utc.astimezone(timezone.utc)

    try:
        origin = geocode_place(data["origin"])
        dest = geocode_place(data["destination"])
        raw_routes = fetch_routes(origin, dest)
    except GeocodingError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except RoutingServiceError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

    sampled_routes = []
    all_coords: list[tuple[float, float]] = []
    for route in raw_routes:
        checkpoints = sample_route_checkpoints(
            coordinates=route["coordinates"],
            total_distance_miles=route["distance_miles"],
            total_duration_seconds=route["duration_seconds"],
            departure_utc=departure_utc,
            interval_miles=data["interval_miles"],
        )
        all_coords.extend((cp["lat"], cp["lon"]) for cp in checkpoints)
        sampled_routes.append({**route, "checkpoints": checkpoints})

    grid_coords = build_corridor_grid_coords(sampled_routes)
    all_coords.extend(grid_coords)

    try:
        weather_map = fetch_weather_for_points(all_coords, departure_utc)
    except WeatherServiceError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

    load_weight = float(data["load_weight_lb"])
    for route in sampled_routes:
        for cp in route["checkpoints"]:
            series = weather_map.get((round(cp["lat"], 2), round(cp["lon"], 2)), {})
            eta_dt = datetime.strptime(cp["eta_utc"], "%Y-%m-%dT%H:%M:%SZ").replace(
                tzinfo=timezone.utc
            )
            wx = sample_hourly_weather(series, eta_dt)
            risk = classify_checkpoint(
                wind_mph=wx["wind_mph"],
                rain_in_hr=wx["rain_in_hr"],
                snow_in_hr=wx["snow_in_hr"],
                load_weight_lb=load_weight,
            )
            cp.update(wx)
            cp.update(risk)

    ranked_routes = rank_routes(sampled_routes)
    heatmap_grid = build_heatmap_payload(grid_coords, weather_map, departure_utc)

    return Response(
        {
            "origin": origin,
            "destination": dest,
            "departure_time_utc": departure_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "load_weight_lb": load_weight,
            "interval_miles": data["interval_miles"],
            "all_routes_hazardous": all(r["summary"]["has_no_travel"] for r in ranked_routes),
            "routes": ranked_routes,
            "heatmap_grid": heatmap_grid,
        }
    )
