from django.urls import path
from .views import AnalyzeRoutesView, GeocodeView, health_view

urlpatterns = [
    path("health/", health_view, name="health"),
    path("geocode/", GeocodeView.as_view(), name="geocode"),
    path("routes/analyze/", AnalyzeRoutesView.as_view(), name="analyze-routes"),
]
