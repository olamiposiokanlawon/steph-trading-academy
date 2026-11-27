from rest_framework.permissions import BasePermission
from apps.enrollments.models import Enrollment


class IsAdminRole(BasePermission):
    message = "You don't have permission to do that."

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and u.role == "admin")


class HasCourseAccess(BasePermission):
    message = "Your course access isn't active yet."

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and Enrollment.objects.filter(
            user=u, status=Enrollment.ACTIVE, course__is_published=True).exists())
