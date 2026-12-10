from routing.services.recommender import rank_routes


def _make_route(route_id, duration_s, segments):
    checkpoints = [
        {
            "mile_marker": idx * 25.0,
            "segment_miles": seg_miles,
            "risk_level": level,
            "risk_score": {"Low": 1, "Moderate": 2, "High": 3, "Severe": 4, "No Travel": 5}[
                level
            ],
            "reason": f"{level} reason",
        }
        for idx, (seg_miles, level) in enumerate(segments)
    ]
    return {
        "id": route_id,
        "name": f"Route {route_id}",
        "distance_miles": sum(s for s, _ in segments),
        "duration_seconds": duration_s,
        "checkpoints": checkpoints,
    }


def test_no_travel_always_ranks_below_safe_route():
    r_no_travel = _make_route("A", 1000, [(90, "Low"), (10, "No Travel")])
    r_severe = _make_route("B", 5000, [(50, "Severe"), (50, "Low")])

    ranked = rank_routes([r_no_travel, r_severe])
    assert [r["id"] for r in ranked] == ["B", "A"]
    assert ranked[0]["is_recommended"] is True
    assert ranked[1]["summary"]["has_no_travel"] is True


def test_tie_breakers_severe_then_high_then_avg_then_duration():
    r_more_severe = _make_route("A", 1000, [(60, "Low"), (40, "Severe")])
    r_more_high = _make_route("B", 1000, [(60, "Low"), (20, "Severe"), (20, "High")])
    r_higher_avg = _make_route(
        "C", 1000, [(50, "Low"), (20, "Severe"), (10, "High"), (20, "Moderate")]
    )
    r_slower = _make_route("D", 4000, [(70, "Low"), (20, "Severe"), (10, "High")])
    r_best = _make_route("E", 3000, [(70, "Low"), (20, "Severe"), (10, "High")])

    ranked = rank_routes([r_more_severe, r_more_high, r_higher_avg, r_slower, r_best])
    assert [r["id"] for r in ranked] == ["E", "D", "C", "B", "A"]
    assert ranked[0]["rank"] == 1
    assert ranked[0]["is_recommended"] is True
