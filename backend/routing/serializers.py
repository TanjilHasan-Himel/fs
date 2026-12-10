from rest_framework import serializers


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
