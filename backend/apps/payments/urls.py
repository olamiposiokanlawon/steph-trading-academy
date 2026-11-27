from django.urls import path
from . import views as v

urlpatterns = [
    path("initialize/", v.InitializeView.as_view()),
    path("bank/", v.BankView.as_view()),
    path("mine/", v.MyPaymentsView.as_view()),
    path("verify/<str:reference>/", v.VerifyView.as_view()),
    path("webhook/paystack/", v.paystack_webhook),
]
