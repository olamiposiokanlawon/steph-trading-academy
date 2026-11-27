from django.contrib.auth import authenticate, login, logout, password_validation
from django.contrib.auth.tokens import default_token_generator
from django.conf import settings
from django.middleware.csrf import get_token
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from apps.core import emails
from .models import User, StudentProfile
from .serializers import UserSerializer, RegisterSerializer, ProfileUpdateSerializer


class Open(APIView):
    permission_classes = [AllowAny]


class AuthThrottled(Open):
    throttle_scope = "auth"

    def get_throttles(self):
        from rest_framework.throttling import ScopedRateThrottle
        return [ScopedRateThrottle()]


class CsrfView(Open):
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class RegisterView(AuthThrottled):
    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = s.save()
        login(request, user)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(AuthThrottled):
    def post(self, request):
        email = str(request.data.get("email", "")).lower().strip()
        password = str(request.data.get("password", ""))
        scope = request.data.get("scope")
        user = authenticate(request, username=email, password=password)
        if not user or not user.is_active or (scope == "admin" and user.role != "admin"):
            raise AuthenticationFailed("Incorrect email or password.")
        login(request, user)
        return Response(UserSerializer(user).data)


class LogoutView(Open):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        s = ProfileUpdateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        if "full_name" in d:
            request.user.full_name = d["full_name"].strip()
            request.user.save(update_fields=["full_name"])
        if "phone" in d:
            p, _ = StudentProfile.objects.get_or_create(user=request.user)
            p.phone = d["phone"]
            p.save()
        return Response(UserSerializer(request.user).data)


class MeAnon(Open):
    """Returns the user, or 401 for anonymous visitors (so the SPA can tell the two apart)."""
    def get(self, request):
        if not request.user.is_authenticated:
            raise AuthenticationFailed("Please log in to continue.")
        return Response(UserSerializer(request.user).data)


class ChangePasswordView(APIView):
    def post(self, request):
        old, new = request.data.get("old_password", ""), request.data.get("new_password", "")
        if not request.user.check_password(old):
            raise ValidationError({"old_password": ["Your current password is incorrect."]})
        try:
            password_validation.validate_password(new, request.user)
        except Exception as e:
            raise ValidationError({"new_password": list(getattr(e, "messages", [str(e)]))})
        request.user.set_password(new)
        request.user.save()
        login(request, request.user)  # keep the session after password change
        return Response({"ok": True})


class PasswordResetRequestView(AuthThrottled):
    def post(self, request):
        email = str(request.data.get("email", "")).lower().strip()
        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            emails.send_password_reset(user, f"{settings.FRONTEND_URL}/student/reset-password/{uid}/{token}")
        return Response({"ok": True})  # same answer whether or not the account exists


class PasswordResetConfirmView(AuthThrottled):
    def post(self, request):
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(request.data.get("uid", ""))))
        except Exception:
            user = None
        if not user or not default_token_generator.check_token(user, request.data.get("token", "")):
            raise ValidationError({"non_field_errors": ["This reset link is invalid or has expired. Please request a new one."]})
        new = request.data.get("new_password", "")
        try:
            password_validation.validate_password(new, user)
        except Exception as e:
            raise ValidationError({"new_password": list(getattr(e, "messages", [str(e)]))})
        user.set_password(new)
        user.save()
        return Response({"ok": True})
