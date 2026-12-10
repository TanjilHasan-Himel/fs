import pytest
from routing.services.risk_engine import classify_checkpoint


@pytest.mark.parametrize(
    ("wind_mph", "expected"),
    [
        (0.0, "Low"),
        (24.99, "Low"),
        (25.0, "Moderate"),
        (34.99, "Moderate"),
        (35.0, "High"),
        (44.99, "High"),
        (45.0, "Severe"),
        (54.99, "Severe"),
        (55.0, "No Travel"),
        (72.0, "No Travel"),
    ],
)
def test_wind_thresholds_light_load(wind_mph, expected):
    result = classify_checkpoint(
        wind_mph=wind_mph, rain_in_hr=0.0, snow_in_hr=0.0, load_weight_lb=20000
    )
    assert result["wind_risk"] == expected
    assert result["risk_level"] == expected


@pytest.mark.parametrize(
    ("rain_in_hr", "expected"),
    [
        (0.0, "Low"),
        (0.09, "Low"),
        (0.10, "Moderate"),
        (0.24, "Moderate"),
        (0.25, "High"),
        (0.49, "High"),
        (0.50, "Severe"),
        (1.00, "Severe"),
        (1.01, "No Travel"),
    ],
)
def test_rain_thresholds(rain_in_hr, expected):
    result = classify_checkpoint(
        wind_mph=5.0, rain_in_hr=rain_in_hr, snow_in_hr=0.0, load_weight_lb=20000
    )
    assert result["rain_risk"] == expected
    assert result["risk_level"] == expected


@pytest.mark.parametrize(
    ("snow_in_hr", "expected"),
    [
        (0.0, "Low"),
        (0.49, "Low"),
        (0.5, "Moderate"),
        (0.99, "Moderate"),
        (1.0, "High"),
        (1.99, "High"),
        (2.0, "Severe"),
        (3.0, "Severe"),
        (3.01, "No Travel"),
    ],
)
def test_snow_thresholds(snow_in_hr, expected):
    result = classify_checkpoint(
        wind_mph=5.0, rain_in_hr=0.0, snow_in_hr=snow_in_hr, load_weight_lb=20000
    )
    assert result["snow_risk"] == expected
    assert result["risk_level"] == expected


def test_load_override_over_30000_at_45_to_54_mph():
    at_limit = classify_checkpoint(
        wind_mph=45.0, rain_in_hr=0.0, snow_in_hr=0.0, load_weight_lb=30000
    )
    assert at_limit["risk_level"] == "Severe"
    assert at_limit["load_override"] is False

    over_limit = classify_checkpoint(
        wind_mph=45.0, rain_in_hr=0.0, snow_in_hr=0.0, load_weight_lb=30001
    )
    assert over_limit["risk_level"] == "No Travel"
    assert over_limit["load_override"] is True


def test_load_override_over_40000_at_35_to_44_mph():
    at_limit = classify_checkpoint(
        wind_mph=38.0, rain_in_hr=0.0, snow_in_hr=0.0, load_weight_lb=40000
    )
    assert at_limit["risk_level"] == "High"
    assert at_limit["load_override"] is False

    over_limit = classify_checkpoint(
        wind_mph=38.0, rain_in_hr=0.0, snow_in_hr=0.0, load_weight_lb=40001
    )
    assert over_limit["risk_level"] == "Severe"
    assert over_limit["load_override"] is True


def test_no_travel_snow_not_downgraded_by_load_override():
    result = classify_checkpoint(
        wind_mph=38.0, rain_in_hr=0.0, snow_in_hr=3.5, load_weight_lb=45000
    )
    assert result["risk_level"] == "No Travel"
