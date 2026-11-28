import os
from django.conf import settings
from rest_framework import serializers
from .models import Course, Module, Lesson, Resource

ALLOWED_EXT = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".zip", ".png", ".jpg", ".jpeg", ".txt"}


class CourseSerializer(serializers.ModelSerializer):
    current_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    early_bird_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = Course
        fields = [
            "id", "title", "slug", "description",
            "early_bird_price", "regular_price", "promo_active",
            "early_bird_ends_at", "early_bird_active",
            "duration_weeks", "is_published", "current_price",
        ]

    def validate(self, a):
        for k in ("early_bird_price", "regular_price"):
            if k in a and a[k] <= 0:
                raise serializers.ValidationError({k: "Price must be greater than zero."})
        return a


class ModuleSerializer(serializers.ModelSerializer):
    lesson_count = serializers.IntegerField(source="lessons.count", read_only=True)

    class Meta:
        model = Module
        fields = ["id", "course", "title", "description", "order", "lesson_count"]


class ResourceSerializer(serializers.ModelSerializer):
    filename = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = ["id", "lesson", "title", "file", "filename"]
        extra_kwargs = {"file": {"write_only": True}}

    def get_filename(self, r):
        return os.path.basename(r.file.name)

    def validate_file(self, f):
        if os.path.splitext(f.name)[1].lower() not in ALLOWED_EXT:
            raise serializers.ValidationError("That file type isn't allowed. Upload a PDF, Office file, image or ZIP.")
        if f.size > settings.MAX_RESOURCE_MB * 1024 * 1024:
            raise serializers.ValidationError(f"Files must be under {settings.MAX_RESOURCE_MB}MB.")
        return f


class LessonSerializer(serializers.ModelSerializer):
    resources = ResourceSerializer(many=True, read_only=True)

    class Meta:
        model = Lesson
        fields = ["id", "module", "title", "description", "video_url", "order", "is_published", "resources"]
