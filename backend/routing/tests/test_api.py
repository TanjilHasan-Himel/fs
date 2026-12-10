from datetime import datetime, timedelta, timezone
import json
from unittest.mock import patch
from django.test import Client


def _recent_iso(hours_ahead: int = 1) -> str:
    dt = (datetime.now(timezone.utc) + timedelta(hours=hours_ahead)).replace(
        minute=0, second=0, microsecond=0
    )
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def test_health_endpoint():
    client = Client()
    resp = client.get("/api/health/")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_analyze_validation_rejects_invalid_interval_weight_and_old_date():
    client = Client()
    resp = client.post(
        "/api/routes/analyze/",
        data=json.dumps(
            {
                "origin": "Denver, CO",
                "destination": "Chicago, IL",
                "departure_time": _recent_iso(1),
                "load_weight_lb": -100,
                "interval_miles": 15,
            }
        ),
        content_type="application/json",
    )
    assert resp.status_code == 400

    old_resp = client.post(
        "/api/routes/analyze/",
        data=json.dumps(
            {
                "origin": "Denver, CO",
                "destination": "Chicago, IL",
                "departure_time": "2020-01-01T00:00:00Z",
                "load_weight_lb": 20000,
                "interval_miles": 25,
            }
        ),
        content_type="application/json",
    )
    assert old_resp.status_code == 400


def test_geocode_validation_rejects_overlong_query():
    client = Client()
    resp = client.get(f"/api/geocode/?q={'x' * 210}")
    assert resp.status_code == 400


@patch("routing.views.geocode_place")
@patch("routing.views.fetch_routes")
@patch("routing.views.fetch_weather_for_points")
def test_analyze_returns_3_ranked_routes_and_heatmap_grid(
    mock_weather, mock_routes, mock_geo
):
    mock_geo.side_effect = [
        {"name": "Denver, CO", "lat": 39.7392, "lon": -104.9903},
        {"name": "Chicago, IL", "lat": 41.8781, "lon": -87.6298},
    ]
    mock_routes.return_value = [
        {
            "id": "route-1",
            "name": "I-80 E",
            "provider": "osrm",
            "distance_miles": 100.0,
            "duration_seconds": 6000,
            "coordinates": [[-104.99, 39.74], [-96.0, 41.0], [-87.63, 41.88]],
        },
        {
            "id": "route-2",
            "name": "I-70 E",
            "provider": "osrm",
            "distance_miles": 110.0,
            "duration_seconds": 6600,
            "coordinates": [[-104.99, 39.74], [-96.0, 39.5], [-87.63, 41.88]],
        },
        {
            "id": "route-3",
            "name": "US-34 E",
            "provider": "osrm",
            "distance_miles": 115.0,
            "duration_seconds": 7000,
            "coordinates": [[-104.99, 39.74], [-96.0, 40.3], [-87.63, 41.88]],
        },
    ]

    base_dt = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    hours = [(base_dt + timedelta(hours=h)).strftime("%Y-%m-%dT%H:00") for h in range(72)]

    def fake_weather(points, _start_dt):
        return {
            (round(lat, 2), round(lon, 2)): {
                "time": hours,
                "wind_speed_10m": [15.0] * len(hours),
                "rain": [0.0] * len(hours),
                "snowfall": [0.0] * len(hours),
            }
            for lat, lon in points
        }

    mock_weather.side_effect = fake_weather

    client = Client()
    resp = client.post(
        "/api/routes/analyze/",
        data=json.dumps(
            {
                "origin": "Denver, CO",
                "destination": "Chicago, IL",
                "departure_time": _recent_iso(1),
                "load_weight_lb": 42000,
                "interval_miles": 25,
            }
        ),
        content_type="application/json",
    )
    assert resp.status_code == 200
    payload = resp.json()
    assert len(payload["routes"]) == 3
    assert payload["routes"][0]["is_recommended"] is True
    assert len(payload["heatmap_grid"]["points"]) > 0
    assert payload["heatmap_grid"]["hours_count"] == 49


@patch("routing.views.suggest_places")
def test_geocode_endpoint_returns_suggestions(mock_suggest):
    mock_suggest.return_value = [
        {"name": "Denver, Colorado, US", "lat": 39.7392, "lon": -104.9903}
    ]
    client = Client()
    resp = client.get("/api/geocode/?q=Denver")
    assert resp.status_code == 200
    assert resp.json()["results"][0]["name"] == "Denver, Colorado, US"
