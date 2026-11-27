from rest_framework.authentication import SessionAuthentication


class SessionAuth401(SessionAuthentication):
    """Session auth that answers anonymous requests with 401 (not 403)."""
    def authenticate_header(self, request):
        return "Session"
