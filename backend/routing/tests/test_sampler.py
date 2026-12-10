from datetime import datetime, timezone
from routing.services.sampler import haversine_miles, sample_route_checkpoints


def test_haversine_known_distance():
    # Roughly 1 degree latitude is ~69 miles
    dist = haversine_miles(40.0, -90.0, 41.0, -90.0)
    assert 68.5 <= dist <= 69.5


def test_sampler_intervals_and_segment_sum():
    # Straight line ~138 miles north
    coords = [[-90.0, 40.0], [-90.0, 41.0], [-90.0, 42.0]]
    total_miles = 138.0
    total_duration = 7200  # 2 hours
    departure = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)

    checkpoints = sample_route_checkpoints(
        coordinates=coords,
        total_distance_miles=total_miles,
        total_duration_seconds=total_duration,
        departure_utc=departure,
        interval_miles=25,
    )

    assert checkpoints[0]["mile_marker"] == 0.0
    assert checkpoints[-1]["mile_marker"] == pytest_approx(total_miles)
    assert checkpoints[1]["mile_marker"] == 25.0
    assert checkpoints[2]["mile_marker"] == 50.0
    assert checkpoints[-1]["eta_utc"] == "2026-12-10T14:00:00Z"

    seg_sum = sum(cp["segment_miles"] for cp in checkpoints)
    assert seg_sum == pytest_approx(total_miles)
    assert all(cp["segment_miles"] > 0 for cp in checkpoints)


def pytest_approx(val):
    import pytest

    return pytest.approx(val, abs=0.05)
