import hashlib
import hmac
import json
import logging
from datetime import timedelta
from django.conf import settings
from django.http import HttpResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from rest_framework.exceptions import APIException, NotFound
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from apps.academy.models import AcademySettings
from apps.courses.models import Course
from apps.enrollments.models import Enrollment
from . import paystack
from .models import Payment
from .services import apply_paystack_result, new_reference

log = logging.getLogger(__name__)
PENDING_TIMEOUT = timedelta(minutes=30)


class Conflict(APIException):
    status_code, default_code = 409, "conflict"


class Unavailable(APIException):
    status_code, default_code = 503, "unavailable"


class EnrolmentClosed(APIException):
    status_code, default_code = 409, "enrolment_closed"
    default_detail = "Enrolment isn't open yet. Please check back soon or contact support."


def _course():
    c = Course.objects.filter(is_published=True).first()
    if not c:
        raise EnrolmentClosed()
    return c


def _already_enrolled(user, course):
    if Enrollment.objects.filter(user=user, course=course, status=Enrollment.ACTIVE).exists():
        raise Conflict("You already have access to this programme. Log in to your student dashboard.")


class Payments(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "payments"


class InitializeView(Payments):
    def post(self, request):
        course = _course()
        _already_enrolled(request.user, course)
        p = Payment.objects.create(reference=new_reference(), user=request.user, course=course, method=Payment.PAYSTACK,
                                   amount_kobo=course.amount_kobo)  # amount always comes from the server, never the browser
        try:
            d = paystack.initialize(request.user.email, p.amount_kobo, p.reference,
                                    f"{settings.FRONTEND_URL}/payment/callback", {"user_id": request.user.id, "course": course.slug})
        except paystack.PaystackError as e:
            p.status, p.failure_reason = Payment.FAILED, f"init:{e}"[:200]
            p.save()
            if str(e) == "not_configured":
                raise Unavailable("Online payment isn't switched on yet. Please choose bank transfer or contact support.")
            raise Unavailable("We couldn't start your payment. Please try again or contact support.")  # real cause is in the server log + Payment.failure_reason
        return Response({"reference": p.reference, "authorization_url": d["authorization_url"], "access_code": d["access_code"]})


class VerifyView(Payments):
    def get(self, request, reference):
        try:
            p = Payment.objects.get(reference=reference, user=request.user, method=Payment.PAYSTACK)
        except Payment.DoesNotExist:
            raise NotFound("We couldn't find that payment.")
        if p.status in (Payment.PENDING, Payment.ABANDONED, Payment.FAILED) and p.flag != "needs_review":
            try:
                data = paystack.verify(reference)
            except paystack.PaystackError:
                return Response({"status": "pending", "reference": reference,
                                "message": "We're still confirming your payment. This can take a minute."}, status=202)
            if data is None:
                if timezone.now() - p.created_at > PENDING_TIMEOUT:
                    p.status = Payment.ABANDONED
                    p.save(update_fields=["status"])
            else:
                p = apply_paystack_result(p.pk, data)
        return Response({"status": p.status, "reference": p.reference, "reason": p.failure_reason if p.status in ("failed", "abandoned") else ""})


class BankView(Payments):
    def post(self, request):
        course = _course()
        _already_enrolled(request.user, course)
        s = AcademySettings.load()
        if not (s.bank_account_number and s.bank_name):
            raise Unavailable("Bank transfer details haven't been set up yet. Please contact support.")
        p = Payment.objects.filter(user=request.user, course=course, method=Payment.BANK, status=Payment.PENDING).first()
        if not p:
            p = Payment.objects.create(reference=new_reference("STA-BT"), user=request.user, course=course,
                                       method=Payment.BANK, amount_kobo=course.amount_kobo)
        return Response({"reference": p.reference, "amount": p.amount_kobo / 100, "bank_name": s.bank_name,
                         "account_name": s.bank_account_name, "account_number": s.bank_account_number})


class MyPaymentsView(APIView):
    def get(self, request):
        qs = Payment.objects.filter(user=request.user)[:20]
        return Response([{"reference": p.reference, "method": p.method, "status": p.status,
                          "amount": p.amount_kobo / 100, "created_at": p.created_at} for p in qs])


@csrf_exempt
def paystack_webhook(request):
    """Paystack -> server. Authenticated by HMAC-SHA512 of the raw body; always re-verifies with Paystack's API."""
    if request.method != "POST":
        return HttpResponse(status=405)
    sig = request.headers.get("X-Paystack-Signature", "")
    expected = hmac.new(settings.PAYSTACK_SECRET_KEY.encode(), request.body, hashlib.sha512).hexdigest()
    if not settings.PAYSTACK_SECRET_KEY or not hmac.compare_digest(sig, expected):
        return HttpResponse(status=401)
    try:
        event = json.loads(request.body)
    except ValueError:
        return HttpResponse(status=400)
    if event.get("event") == "charge.success":
        ref = (event.get("data") or {}).get("reference")
        p = Payment.objects.filter(reference=ref, method=Payment.PAYSTACK).first()
        if p:
            try:
                data = paystack.verify(ref) or event["data"]
                apply_paystack_result(p.pk, data)
            except paystack.PaystackError:
                return HttpResponse(status=500)  # ask Paystack to retry later
        else:
            log.warning("Webhook for unknown reference %s", ref)
    return HttpResponse(status=200)
