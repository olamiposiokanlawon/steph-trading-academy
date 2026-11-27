"""Pure helpers for reading Render/.env values safely (tested in apps/core/tests.py)."""
from urllib.parse import urlparse


def clean_origin(value):
    """'steph.onrender.com/' -> 'https://steph.onrender.com'. Trailing slashes/paths are removed, a missing scheme becomes https."""
    v = (value or "").strip().strip('"').strip("'")
    if not v:
        return ""
    if not v.startswith(("http://", "https://")):
        v = "https://" + v
    p = urlparse(v)
    return f"{p.scheme}://{p.netloc}"


def clean_host(value):
    """'https://api.example.com/' -> 'api.example.com' (ALLOWED_HOSTS must be bare hostnames)."""
    v = (value or "").strip().strip('"').strip("'")
    if "://" in v:
        v = urlparse(v).netloc
    return v.split("/")[0]


def unique(seq):
    seen, out = set(), []
    for x in seq:
        if x and x not in seen:
            seen.add(x)
            out.append(x)
    return out
