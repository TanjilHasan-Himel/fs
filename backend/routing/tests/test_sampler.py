from datetime import datetime, timezone
import pytest
from routing.services.sampler import haversine_miles, sample_route_checkpoints


def test_haversine_known_distance():
    dist = haversine_miles(40.0, -90.0, 41.0, -90.0)
    assert 68.5 <= dist <= 69.5


def test_sampler_intervals_and_segment_sum():
    coords = [[-90.0, 40.0], [-90.0, 41.0], [-90.0, 42.0]]
    total_miles = 138.0
    total_duration = 7200
    departure = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)

    checkpoints = sample_route_checkpoints(
        coordinates=coords,
        total_distance_miles=total_miles,
        total_duration_seconds=total_duration,
        departure_utc=departure,
        interval_miles=25,
    )

    assert checkpoints[0]["mile_marker"] == 0.0
    assert checkpoints[-1]["mile_marker"] == pytest.approx(total_miles, abs=0.05)
    assert checkpoints[1]["mile_marker"] == 25.0
    assert checkpoints[2]["mile_marker"] == 50.0
    assert checkpoints[-1]["eta_utc"] == "2026-12-10T14:00:00Z"

    seg_sum = sum(cp["segment_miles"] for cp in checkpoints)
    assert seg_sum == pytest.approx(total_miles, abs=0.05)
    assert all(cp["segment_miles"] > 0 for cp in checkpoints)
