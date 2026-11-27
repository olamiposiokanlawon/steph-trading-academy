import logging
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler

log = logging.getLogger(__name__)


def api_exception_handler(exc, context):
    """Every error becomes {"error": {"code", "message", "fields"}} - never a stack trace."""
    resp = exception_handler(exc, context)
    if resp is None:
        log.exception("Unhandled API error", exc_info=exc)
        return Response({"error": {"code": "server_error", "message": "Something went wrong on our side. Please try again shortly.", "fields": {}}}, status=500)
    fields, data = {}, resp.data
    if isinstance(exc, ValidationError):
        fields = data if isinstance(data, dict) else {"non_field_errors": data}
        message = "Please check the highlighted fields."
        if isinstance(data, dict) and "non_field_errors" in data:
            message = " ".join(str(m) for m in data["non_field_errors"])
    else:
        message = str(data.get("detail", "Request failed.")) if isinstance(data, dict) else "Request failed."
    if resp.status_code == 429:
        message = "Too many attempts. Please wait a moment and try again."
    code = getattr(getattr(exc, "detail", None), "code", None) or getattr(exc, "default_code", "error")
    resp.data = {"error": {"code": str(code), "message": message, "fields": fields}}
    return resp
