class NoStoreApiMiddleware:
    """API responses are per-user (cookies): never let a CDN/proxy/browser cache them."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        resp = self.get_response(request)
        if request.path.startswith("/api/"):
            resp["Cache-Control"] = "no-store, private"
            resp["Vary"] = ", ".join(filter(None, [resp.get("Vary"), "Cookie"]))
        return resp
