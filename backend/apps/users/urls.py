from django.urls import path
from . import views as v

urlpatterns = [
    path("csrf/", v.CsrfView.as_view()),
    path("register/", v.RegisterView.as_view()),
    path("login/", v.LoginView.as_view()),
    path("logout/", v.LogoutView.as_view()),
    path("session/", v.MeAnon.as_view()),
    path("me/", v.MeView.as_view()),
    path("change-password/", v.ChangePasswordView.as_view()),
    path("password-reset/", v.PasswordResetRequestView.as_view()),
    path("password-reset/confirm/", v.PasswordResetConfirmView.as_view()),
]
