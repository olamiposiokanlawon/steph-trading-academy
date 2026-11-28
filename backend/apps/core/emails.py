import logging
import threading
from django.conf import settings
from django.core.mail import EmailMultiAlternatives

log = logging.getLogger(__name__)


def _wrap(title, body_html, cta_text=None, cta_url=None):
    btn = (f'<p style="margin:28px 0"><a href="{cta_url}" style="background:#1b1917;color:#f6f1ea;padding:14px 26px;'
           f'text-decoration:none;font-weight:600">{cta_text}</a></p>') if cta_url else ""
    return (f'<div style="background:#f6f1ea;padding:32px 16px;font-family:Georgia,serif;color:#1b1917">'
            f'<div style="max-width:560px;margin:auto;background:#fff;padding:36px"><h2 style="margin:0 0 16px">{title}</h2>'
            f'<div style="font:16px/1.6 Arial,sans-serif">{body_html}{btn}</div>'
            f'<p style="font:12px Arial;color:#777;margin-top:30px">Steph Trading Academy. Trading involves risk; no profits are guaranteed.</p></div></div>')


def _deliver(to, subject, text, html):
    try:
        msg = EmailMultiAlternatives(subject, text, settings.DEFAULT_FROM_EMAIL, [to])
        msg.attach_alternative(html, "text/html")
        msg.send(fail_silently=False)  # bounded by EMAIL_TIMEOUT in settings
    except Exception:  # never break a payment flow because email failed
        log.exception("Email send failed to %s", to)


def send(to, subject, text, html):
    """Fire-and-forget: a slow or blocked SMTP server must never hold up (or time out) a payment/verify request."""
    threading.Thread(target=_deliver, args=(to, subject, text, html), daemon=True).start()
    return True


def send_payment_confirmation(user, payment):
    amount = f"₦{payment.amount_kobo / 100:,.0f}"
    body = (f"<p>Hi {user.full_name.split(' ')[0]},</p><p>We've received your payment of <b>{amount}</b> "
            f"(reference <b>{payment.reference}</b>). Thank you.</p>")
    send(user.email, "Payment confirmation - Steph Trading Academy",
         f"Payment of {amount} received. Reference: {payment.reference}.", _wrap("Payment confirmed", body))


def send_welcome(user):
    url = f"{settings.FRONTEND_URL}/student/dashboard"
    body = ("<p>Welcome to Steph Trading Academy! Your access is now active.</p>"
            "<p>Log in with the email you registered with to start Week 1, watch the lessons and download your resources.</p>")
    send(user.email, "Welcome to Steph Trading Academy", f"Welcome! Log in: {url}",
         _wrap("Welcome to the academy", body, "Go to my course", url))


def send_password_reset(user, link):
    body = "<p>We received a request to reset your password. This link expires in 2 hours. If this wasn't you, ignore this email.</p>"
    send(user.email, "Reset your password", f"Reset your password: {link}", _wrap("Reset your password", body, "Choose a new password", link))


def send_bank_rejected(user, reference):
    body = (f"<p>We couldn't match your bank transfer (reference <b>{reference}</b>) to a received payment. "
            "If you've paid, reply to this email with your transfer receipt and we'll sort it out.</p>")
    send(user.email, "About your bank transfer", f"We couldn't confirm transfer {reference}.", _wrap("Transfer not confirmed", body))
