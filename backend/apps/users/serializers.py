from django.contrib.auth import password_validation
from rest_framework import serializers
from apps.enrollments.models import Enrollment
from .models import User, StudentProfile


class UserSerializer(serializers.ModelSerializer):
    phone = serializers.SerializerMethodField()
    has_access = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "role", "phone", "has_access"]

    def get_phone(self, u):
        p = StudentProfile.objects.filter(user=u).first()
        return p.phone if p else ""

    def get_has_access(self, u):
        return Enrollment.objects.filter(user=u, status=Enrollment.ACTIVE, course__is_published=True).exists()


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate_email(self, v):
        v = v.lower().strip()
        if User.objects.filter(email=v).exists():
            raise serializers.ValidationError("An account with this email already exists. Please log in.")
        return v

    def validate_full_name(self, v):
        v = v.strip()
        if len(v) < 2:
            raise serializers.ValidationError("Please enter your full name.")
        return v

    def validate(self, attrs):
        password_validation.validate_password(attrs["password"], User(email=attrs["email"], full_name=attrs["full_name"]))
        return attrs

    def create(self, data):
        user = User.objects.create_user(email=data["email"], password=data["password"], full_name=data["full_name"])
        StudentProfile.objects.create(user=user)
        return user


class ProfileUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=False)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True)
