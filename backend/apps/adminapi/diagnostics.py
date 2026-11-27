import os
from urllib.parse import urlparse
from django.conf import settings
from django.db import connection
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.academy.models import AcademySettings
from apps.core.permissions import IsAdminRole
from apps.courses.models import Course
from apps.users.models import User

IMAGE_FIELDS = ["logo", "hero_image", "about_image", "band_image"]


def _mask(h):
    return (h[:4] + "…" + h[-12:]) if h and len(h) > 18 else h


def _mode(key):
    return "test" if key.startswith(("sk_test_", "pk_test_")) else "live" if key.startswith(("sk_live_", "pk_live_")) else ("unset" if not key else "unknown")


class DiagnosticsView(APIView):
    """Admin-only, secret-free system check. Answers: right database? course published? images really on disk? cookies OK? Paystack mode?"""
    permission_classes = [IsAdminRole]

    def get(self, request):
        checks = []

        def add(name, ok, detail, fix=""):
            checks.append({"name": name, "status": "ok" if ok else "problem", "detail": detail, "fix": "" if ok else fix})

        db = settings.DATABASES["default"]
        engine = db["ENGINE"].split(".")[-1]
        add("Database engine", "postgres" in engine, f"{engine} @ {_mask(db.get('HOST', ''))} / {db.get('NAME', '')}",
            "Production must use PostgreSQL: set DATABASE_URL to the Render PostgreSQL Internal Database URL.")
        courses = Course.objects.count()
        pub = Course.objects.filter(is_published=True).count()
        add("Published course", pub >= 1, f"{courses} course(s), {pub} published",
            "Admin > Course > tick 'Published' and Save (or deploy once with PUBLISH_COURSE=true).")
        add("Academy settings row", AcademySettings.objects.filter(pk=1).exists(), "settings saved in this database")
        admins = User.objects.filter(role="admin", is_active=True).count()
        add("Admin accounts", admins >= 1, f"{admins} active admin(s); {User.objects.filter(role='student').count()} student(s)")

        local = not settings.USE_S3_STORAGE
        if local:
            root = str(settings.MEDIA_ROOT)
            try:
                persistent = os.stat(root).st_dev != os.stat("/").st_dev if os.path.exists(root) else False
            except OSError:
                persistent = False
            add("Upload storage", persistent or not settings.ON_RENDER,
                f"local folder {root} ({'separate mounted disk' if persistent else 'container filesystem'})",
                "On Render this folder is wiped at every deploy. Attach a Persistent Disk and set MEDIA_ROOT/PRIVATE_MEDIA_ROOT under its mount path, or configure S3/R2 (S3_* variables).")
        else:
            add("Upload storage", True, "S3-compatible object storage (persistent)")
        s = AcademySettings.load()
        missing = []
        for f in IMAGE_FIELDS:
            fld = getattr(s, f)
            if fld and fld.name:
                try:
                    if not fld.storage.exists(fld.name):
                        missing.append(f)
                except Exception:
                    missing.append(f)
        add("Saved images exist on storage", not missing, "all saved images found" if not missing else f"saved in database but FILE MISSING: {', '.join(missing)}",
            "These files were lost (ephemeral storage). Fix storage first, then re-upload them once in Admin > Settings.")

        origin = request.headers.get("Origin") or request.headers.get("Referer", "")
        o = f"{urlparse(origin).scheme}://{urlparse(origin).netloc}" if origin else ""
        add("Frontend URL configured", settings.FRONTEND_URL.startswith("https://") or settings.DEBUG, settings.FRONTEND_URL,
            "FRONTEND_URL must be your static-site address, e.g. https://steph-trading-academy-2.onrender.com (no trailing slash).")
        add("CSRF trusted origins include frontend", settings.FRONTEND_URL in settings.CSRF_TRUSTED_ORIGINS, ", ".join(settings.CSRF_TRUSTED_ORIGINS))
        add("Request came via frontend origin", not o or o == settings.FRONTEND_URL, f"browser origin seen by API: {o or '(none)'}",
            "If this shows the backend address, the React app is calling the API directly (cross-site). Clear VITE_API_URL and add the /api/* rewrite.")
        add("Session cookie SameSite", settings.SESSION_COOKIE_SAMESITE.lower() == "lax", f"SameSite={settings.SESSION_COOKIE_SAMESITE}, Secure={settings.SESSION_COOKIE_SECURE}",
            "Use COOKIE_SAMESITE=Lax with the same-origin proxy. 'None' is third-party-cookie territory and is blocked by Safari and many mobile browsers.")
        add("Debug mode off", not settings.DEBUG, f"DEBUG={settings.DEBUG}", "Set DEBUG=False on Render.")

        sk, pk = settings.PAYSTACK_SECRET_KEY, settings.PAYSTACK_PUBLIC_KEY
        add("Paystack keys", bool(sk) and _mode(sk) == _mode(pk) and _mode(sk) != "unknown", f"secret={_mode(sk)}, public={_mode(pk)} (keys never shown)",
            "Set PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY from the SAME mode (both test or both live).")
        host = request.get_host()
        add("Paystack webhook URL", True, f"{request.scheme}://{host}/api/payments/webhook/paystack/  (paste into Paystack > Settings > API Keys & Webhooks, in the matching Test/Live mode)")
        add("Email", bool(settings.EMAIL_HOST), "SMTP configured" if settings.EMAIL_HOST else "console only (emails are NOT delivered)",
            "Set EMAIL_HOST/EMAIL_HOST_USER/EMAIL_HOST_PASSWORD/DEFAULT_FROM_EMAIL.")
        return Response({"checks": checks, "ok": all(c["status"] == "ok" for c in checks)})
