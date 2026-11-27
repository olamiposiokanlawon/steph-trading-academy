import logging
import secrets
from django.db import transaction
from django.utils import timezone
from apps.core import emails
from apps.enrollments.models import Enrollment, set_enrollment
from .models import Payment

log = logging.getLogger(__name__)


def new_reference(prefix="STA"):
    return f"{prefix}-{secrets.token_hex(8)}"


def _send_emails(payment_id):
    p = Payment.objects.select_related("user").get(pk=payment_id)
    with transaction.atomic():
        p = Payment.objects.select_for_update().get(pk=payment_id)
        if p.emails_sent:
            return
        p.emails_sent = True
        p.save(update_fields=["emails_sent"])
    emails.send_payment_confirmation(p.user, p)
    emails.send_welcome(p.user)


def _grant(p, flag_duplicate=True):
    already = Enrollment.objects.filter(user=p.user, course=p.course, status=Enrollment.ACTIVE).exists()
    if already and flag_duplicate:
        p.flag = "duplicate_payment"  # customer paid twice: admin should refund the extra payment
    set_enrollment(p.user, p.course, True)


@transaction.atomic
def apply_paystack_result(payment_id, data):
    """Idempotent. Called from both the verify endpoint and the webhook; whichever runs first wins."""
    p = Payment.objects.select_for_update().select_related("user", "course").get(pk=payment_id)
    if p.status == Payment.SUCCESS:
        return p
    ps = (data.get("status") or "").lower()
    if ps == "success":
        problems = []
        if int(data.get("amount") or 0) != p.amount_kobo:
            problems.append("amount_mismatch")
        if (data.get("currency") or "").upper() != p.currency:
            problems.append("currency_mismatch")
        if ((data.get("customer") or {}).get("email") or "").lower() != p.user.email.lower():
            problems.append("email_mismatch")
        if data.get("reference") != p.reference:
            problems.append("reference_mismatch")
        p.raw = data
        if problems:  # money may have moved but it doesn't match the order: never grant access automatically
            p.status, p.failure_reason, p.flag = Payment.FAILED, ",".join(problems), "needs_review"
            p.save()
            log.warning("Payment %s failed verification: %s", p.reference, problems)
            return p
        p.status, p.paid_at = Payment.SUCCESS, timezone.now()
        p.channel, p.paystack_id = data.get("channel") or "", data.get("id")
        _grant(p)
        p.save()
        transaction.on_commit(lambda: _send_emails(p.pk))
    elif ps in ("failed", "reversed"):
        p.status, p.failure_reason, p.raw = Payment.FAILED, (data.get("gateway_response") or ps)[:200], data
        p.save()
    elif ps == "abandoned":
        p.status, p.raw = Payment.ABANDONED, data
        p.save()
    return p  # anything else ("ongoing", "pending", "processing", "queued") stays pending


@transaction.atomic
def confirm_bank_payment(payment_id, admin):
    p = Payment.objects.select_for_update().select_related("user", "course").get(pk=payment_id)
    if p.method != Payment.BANK or p.status != Payment.PENDING:
        raise ValueError("Only pending bank transfers can be confirmed.")
    p.status, p.paid_at, p.confirmed_by = Payment.SUCCESS, timezone.now(), admin
    _grant(p)
    p.save()
    transaction.on_commit(lambda: _send_emails(p.pk))
    return p


@transaction.atomic
def reject_bank_payment(payment_id, admin):
    p = Payment.objects.select_for_update().select_related("user").get(pk=payment_id)
    if p.method != Payment.BANK or p.status != Payment.PENDING:
        raise ValueError("Only pending bank transfers can be rejected.")
    p.status, p.confirmed_by = Payment.REJECTED, admin
    p.save()
    transaction.on_commit(lambda: emails.send_bank_rejected(p.user, p.reference))
    return p
