from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch
import pytest
from routing.services.geocoding import geocode_place, suggest_places
from routing.services.heatmap_grid import build_corridor_grid_coords, build_heatmap_payload
from routing.services.http_client import safe_get
from routing.services.weather_client import WeatherServiceError, fetch_weather_for_points


def test_http_client_blocks_non_allowlisted_host():
    with pytest.raises(ValueError):
        safe_get("https://evil.example.com/steal")


@patch("routing.services.http_client.requests.get")
def test_weather_client_rejects_error_payload(mock_get):
    resp = MagicMock()
    resp.raise_for_status.return_value = None
    resp.json.return_value = {"error": True, "reason": "bad coords"}
    mock_get.return_value = resp

    with pytest.raises(WeatherServiceError):
        fetch_weather_for_points([(39.74, -104.99)], datetime.now(timezone.utc))


def test_heatmap_grid_builds_49_hour_series():
    routes = [{"coordinates": [[-104.99, 39.74], [-96.0, 41.0], [-87.63, 41.88]]}]
    coords = build_corridor_grid_coords(routes)
    assert 1 <= len(coords) <= 36

    dep = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)
    hours = [(dep + timedelta(hours=h)).strftime("%Y-%m-%dT%H:00") for h in range(55)]
    wx_map = {
        pt: {
            "time": hours,
            "wind_speed_10m": [float(h) for h in range(55)],
            "rain": [0.1] * 55,
            "snowfall": [0.0] * 55,
        }
        for pt in coords
    }
    grid = build_heatmap_payload(coords, wx_map, dep, hours_count=49)
    assert grid["hours_count"] == 49
    assert grid["points"][0]["wind"][10] == 10.0


@patch("routing.services.http_client.requests.get")
def test_geocoding_parses_city_state_and_boosts_admin1_match(mock_get):
    hit = MagicMock()
    hit.raise_for_status.return_value = None
    hit.json.return_value = {
        "results": [
            {
                "name": "Denver",
                "admin1": "Iowa",
                "country_code": "US",
                "latitude": 42.67,
                "longitude": -92.33,
            },
            {
                "name": "Denver",
                "admin1": "Colorado",
                "country_code": "US",
                "latitude": 39.74,
                "longitude": -104.98,
            },
        ]
    }
    mock_get.return_value = hit

    places = suggest_places("Denver, CO")
    assert places[0]["admin1"] == "Colorado"
    assert mock_get.call_args.kwargs["params"]["name"] == "Denver"


def test_geocode_place_accepts_direct_gps_coordinates():
    loc = geocode_place("My Location (41.8781, -87.6298)")
    assert loc["lat"] == pytest.approx(41.8781, abs=1e-4)
    assert loc["lon"] == pytest.approx(-87.6298, abs=1e-4)
