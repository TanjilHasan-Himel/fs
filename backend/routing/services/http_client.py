from urllib.parse import urlparse
import requests
from django.conf import settings

ALLOWLISTED_API_HOSTS = frozenset(
    {
        "geocoding-api.open-meteo.com",
        "api.openrouteservice.org",
        "router.project-osrm.org",
        "api.open-meteo.com",
    }
)


def _assert_allowlisted_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWLISTED_API_HOSTS:
        raise ValueError(f"Blocked outbound request to non-allowlisted host: {parsed.hostname}")


def safe_get(url: str, *, params: dict | None = None) -> requests.Response:
    _assert_allowlisted_url(url)
    return requests.get(
        url,
        params=params,
        timeout=settings.HTTP_TIMEOUT_SECONDS,
        allow_redirects=False,
    )


def safe_post(url: str, *, json: dict, headers: dict) -> requests.Response:
    _assert_allowlisted_url(url)
    return requests.post(
        url,
        json=json,
        headers=headers,
        timeout=settings.HTTP_TIMEOUT_SECONDS,
        allow_redirects=False,
    )
