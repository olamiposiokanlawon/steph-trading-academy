from django.contrib import admin
from apps.core import views as core_views
from django.urls import include, path, re_path
from django.views.static import serve
from django.conf import settings

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", core_views.health),
    path("api/auth/", include("apps.users.urls")),
    path("api/", include("apps.academy.urls")),
    path("api/payments/", include("apps.payments.urls")),
    path("api/student/", include("apps.courses.urls")),
    path("api/admin/", include("apps.adminapi.urls")),
    # Public images (logo/photos). For heavy traffic serve /media from nginx or object storage instead.
    re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
]
