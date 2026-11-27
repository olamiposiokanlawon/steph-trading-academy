from django.conf import settings
from django.db import models
from django.utils import timezone


class Enrollment(models.Model):
    PENDING, ACTIVE, INACTIVE = "pending", "active", "inactive"
    STATUS = [(PENDING, "Pending"), (ACTIVE, "Active"), (INACTIVE, "Inactive")]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="enrollments")
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="enrollments")
    status = models.CharField(max_length=10, choices=STATUS, default=PENDING)
    activated_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        unique_together = ("user", "course")


def set_enrollment(user, course, active):
    e, _ = Enrollment.objects.get_or_create(user=user, course=course)
    e.status = Enrollment.ACTIVE if active else Enrollment.INACTIVE
    if active and not e.activated_at:
        e.activated_at = timezone.now()
    e.save()
    return e
