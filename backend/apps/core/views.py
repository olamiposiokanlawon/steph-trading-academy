from django.http import JsonResponse


def health(request):
    """Public, secret-free. Open https://<your-frontend>/api/health/ : if you see this JSON, the frontend->backend proxy works."""
    out = {"ok": True, "database": False, "course_published": False}
    try:
        from apps.courses.models import Course
        out["course_published"] = Course.objects.filter(is_published=True).exists()
        out["database"] = True
    except Exception:
        out["ok"] = False
    return JsonResponse(out, status=200 if out["ok"] else 503)
