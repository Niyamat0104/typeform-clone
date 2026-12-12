"""Outbound URL safety for webhooks (SSRF protection)."""
import ipaddress
import socket
from urllib.parse import urlparse

from ..config import settings


def check_webhook_url(url: str) -> str | None:
    """Return an error message if the URL must not be called, else None."""
    try:
        u = urlparse(url)
    except ValueError:
        return "Invalid URL"
    if u.scheme not in ("http", "https") or not u.hostname:
        return "Only http(s) URLs are allowed"
    if u.username or u.password:
        return "URLs with credentials are not allowed"
    if settings.allow_private_webhooks:
        return None
    try:
        infos = socket.getaddrinfo(u.hostname, u.port or (443 if u.scheme == "https" else 80), proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        return "Host could not be resolved"
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if (
            ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast
            or ip.is_reserved or ip.is_unspecified
        ):
            return "Webhooks to private or local addresses are blocked"
    return None
