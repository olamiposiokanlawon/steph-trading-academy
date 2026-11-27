from django.conf import settings
from django.db import models
from django.utils import timezone


class Payment(models.Model):
    PENDING, SUCCESS, FAILED, ABANDONED, REJECTED = "pending", "success", "failed", "abandoned", "rejected"
    STATUS = [(s, s.title()) for s in (PENDING, SUCCESS, FAILED, ABANDONED, REJECTED)]
    PAYSTACK, BANK = "paystack", "bank"
    METHODS = [(PAYSTACK, "Paystack"), (BANK, "Bank transfer")]
    reference = models.CharField(max_length=64, unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="payments")
    course = models.ForeignKey("courses.Course", on_delete=models.PROTECT, related_name="payments")
    method = models.CharField(max_length=10, choices=METHODS)
    status = models.CharField(max_length=10, choices=STATUS, default=PENDING)
    amount_kobo = models.PositiveBigIntegerField()
    currency = models.CharField(max_length=3, default="NGN")
    channel = models.CharField(max_length=30, blank=True)
    paystack_id = models.BigIntegerField(null=True, blank=True)
    failure_reason = models.CharField(max_length=200, blank=True)
    flag = models.CharField(max_length=40, blank=True)  # e.g. duplicate_payment, needs_review
    raw = models.JSONField(default=dict, blank=True)
    emails_sent = models.BooleanField(default=False)
    confirmed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(default=timezone.now)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.reference
