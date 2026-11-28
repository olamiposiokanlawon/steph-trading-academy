from decimal import Decimal
from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.db import models
from django.utils import timezone


def private_storage():
    """Course PDFs: never public. S3 bucket (signed, private) when configured, else the private folder/disk."""
    if settings.USE_S3_STORAGE:
        from storages.backends.s3 import S3Storage
        return S3Storage(bucket_name=settings.S3_BUCKET_PRIVATE, access_key=settings.S3_ACCESS_KEY_ID, secret_key=settings.S3_SECRET_ACCESS_KEY,
                         endpoint_url=settings.S3_ENDPOINT_URL or None, region_name=settings.S3_REGION, querystring_auth=True,
                         default_acl="private", file_overwrite=False)
    return FileSystemStorage(location=settings.PRIVATE_MEDIA_ROOT)


class Course(models.Model):
    title = models.CharField(max_length=160, default="6 Weeks Forex Trading Training")
    slug = models.SlugField(unique=True, default="forex-6-weeks")
    description = models.TextField(blank=True)
    early_bird_price = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("30000"))
    regular_price = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("50000"))
    promo_active = models.BooleanField(default=True)
    early_bird_ends_at = models.DateTimeField(null=True, blank=True)  # after this moment the regular price is charged automatically

    duration_weeks = models.PositiveSmallIntegerField(default=6)
    is_published = models.BooleanField(default=True)

    @property
    def early_bird_active(self):
        if not self.promo_active:
            return False
        return not (self.early_bird_ends_at and timezone.now() >= self.early_bird_ends_at)

    @property
    def current_price(self):
        return self.early_bird_price if self.early_bird_active else self.regular_price
    @property
    def amount_kobo(self):
        return int(self.current_price * 100)

    def __str__(self):
        return self.title


class Module(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="modules")
    title = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class Lesson(models.Model):
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name="lessons")
    title = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    video_url = models.URLField(max_length=500, blank=True)  # YouTube/Vimeo/Bunny/Cloudflare embed URL or direct .mp4
    order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class Resource(models.Model):
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name="resources")
    title = models.CharField(max_length=160)
    file = models.FileField(upload_to="resources/", storage=private_storage)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.title


class LessonProgress(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="progress")
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name="progress")
    completed_at = models.DateTimeField(default=timezone.now)

    class Meta:
        unique_together = ("user", "lesson")
