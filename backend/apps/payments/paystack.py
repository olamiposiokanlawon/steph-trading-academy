"""Thin Paystack client. The secret key is read from the environment and never leaves the server."""
import requests
from django.conf import settings

BASE = "https://api.paystack.co"


class PaystackError(Exception):
    pass


def _request(method, path, **kw):
    if not settings.PAYSTACK_SECRET_KEY:
        raise PaystackError("not_configured")
    try:
        r = requests.request(method, BASE + path, headers={"Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}"}, timeout=15, **kw)
    except requests.RequestException as e:
        raise PaystackError("network") from e
    if r.status_code >= 500:
        try:
            message = r.json().get("message", "")
        except ValueError:
            message = r.text[:200]
        raise PaystackError(f"upstream:{r.status_code}:{message}")
    try:
        return r.status_code, r.json()
    except ValueError as e:
        raise PaystackError("bad_response") from e


def initialize(email, amount_kobo, reference, callback_url, metadata):
    status, body = _request("POST", "/transaction/initialize", json={
        "email": email, "amount": amount_kobo, "currency": "NGN", "reference": reference,
        "callback_url": callback_url, "metadata": metadata})
    if status != 200 or not body.get("status"):
        raise PaystackError(body.get("message", "init_failed"))
    return body["data"]  # authorization_url, access_code, reference


def verify(reference):
    """Returns Paystack's transaction data, or None if Paystack has no such transaction (customer never reached checkout)."""
    status, body = _request("GET", f"/transaction/verify/{reference}")
    if status == 404:
        return None
    if status != 200 or not body.get("status"):
        raise PaystackError(body.get("message", "verify_failed"))
    return body["data"]
