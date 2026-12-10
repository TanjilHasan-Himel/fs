from unittest.mock import MagicMock, patch
from routing.services.routes_client import fetch_routes


@patch("routing.services.http_client.requests.get")
def test_fetch_routes_generates_3_distinct_routes_when_osrm_returns_one(mock_get):
    def fake_osrm(url, params=None, timeout=None, allow_redirects=False):
        resp = MagicMock()
        resp.raise_for_status.return_value = None
        if ";-104.99030,39.73920;" in url or url.count(";") == 1:
            resp.json.return_value = {
                "code": "Ok",
                "routes": [
                    {
                        "distance": 160934.0,
                        "duration": 6000.0,
                        "legs": [{"summary": "I-80 E"}],
                        "geometry": {
                            "coordinates": [[-104.99, 39.74], [-96.0, 40.8], [-87.63, 41.88]]
                        },
                    }
                ],
            }
        elif url.count(";") == 2:
            # Return distinct coordinates based on waypoint index in URL
            parts = url.split("/")[-1].split(";")
            mid_lon, mid_lat = map(float, parts[1].split(","))
            resp.json.return_value = {
                "code": "Ok",
                "routes": [
                    {
                        "distance": 175000.0 + abs(mid_lat) * 100,
                        "duration": 6500.0,
                        "legs": [{"summary": f"Via {mid_lat:.1f}"}],
                        "geometry": {
                            "coordinates": [
                                [-104.99, 39.74],
                                [mid_lon, mid_lat],
                                [-87.63, 41.88],
                            ]
                        },
                    }
                ],
            }
        return resp

    mock_get.side_effect = fake_osrm
    origin = {"lat": 39.7392, "lon": -104.9903}
    dest = {"lat": 41.8781, "lon": -87.6298}

    routes = fetch_routes(origin, dest)
    assert len(routes) == 3
    assert [r["id"] for r in routes] == ["route-1", "route-2", "route-3"]
