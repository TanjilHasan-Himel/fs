from datetime import timedelta
import math
from django.utils import timezone
from rest_framework import serializers


class GeocodeQuerySerializer(serializers.Serializer):
    q = serializers.CharField(max_length=200, trim_whitespace=True, required=False, allow_blank=True)


class AnalyzeRoutesSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=200, trim_whitespace=True)
    destination = serializers.CharField(max_length=200, trim_whitespace=True)
    departure_time = serializers.DateTimeField()
    load_weight_lb = serializers.FloatField(min_value=0.0, max_value=200000.0)
    interval_miles = serializers.ChoiceField(choices=[10, 25, 50], default=25)

    def validate_origin(self, value: str) -> str:
        if len(value) < 2:
            raise serializers.ValidationError("Origin must be at least 2 characters.")
        return value

    def validate_destination(self, value: str) -> str:
        if len(value) < 2:
            raise serializers.ValidationError("Destination must be at least 2 characters.")
        return value

    def validate_load_weight_lb(self, value: float) -> float:
        if not math.isfinite(value):
            raise serializers.ValidationError("Load weight must be a finite number.")
        return value

    def validate_departure_time(self, value):
        dt = value if value.tzinfo else value.replace(tzinfo=timezone.utc)
        now = timezone.now()
        # Keep 12-day cap so 24h+ trips and 48h heatmap stay inside Open-Meteo's 16-day horizon.
        if dt < now - timedelta(hours=24) or dt > now + timedelta(days=12):
            raise serializers.ValidationError(
                "Departure time must be within the 12-day live forecast window."
            )
        return dt
