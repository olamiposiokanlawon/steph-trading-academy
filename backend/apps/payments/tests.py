"""Run with: python manage.py test   (uses a throwaway test database)."""
import hashlib, hmac, json
from unittest import mock
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from apps.courses.models import Course, Module, Lesson
from apps.enrollments.models import Enrollment
from apps.users.models import User
from .models import Payment
from .services import apply_paystack_result, confirm_bank_payment


def paid_data(p, **over):
    d = {"status": "success", "reference": p.reference, "amount": p.amount_kobo, "currency": "NGN", "id": 99,
         "channel": "card", "customer": {"email": p.user.email}}
    d.update(over)
    return d


class PaymentFlowTests(TestCase):
    def setUp(self):
        self.course = Course.objects.create()
        self.user = User.objects.create_user("a@x.com", "Passw0rd!x", full_name="Ada Obi")
        self.p = Payment.objects.create(reference="STA-1", user=self.user, course=self.course, method="paystack", amount_kobo=self.course.amount_kobo)

    def active(self):
        return Enrollment.objects.filter(user=self.user, status="active").exists()

    def test_success_grants_access_once(self):
        apply_paystack_result(self.p.pk, paid_data(self.p))
        apply_paystack_result(self.p.pk, paid_data(self.p))
        self.assertTrue(self.active())
        self.assertEqual(Payment.objects.get(pk=self.p.pk).status, "success")

    def test_wrong_amount_or_currency_or_email_never_grants(self):
        for bad in ({"amount": 100}, {"currency": "USD"}, {"customer": {"email": "other@x.com"}}):
            p = Payment.objects.create(reference=f"R{len(bad)}{list(bad)[0]}", user=self.user, course=self.course, method="paystack", amount_kobo=self.course.amount_kobo)
            apply_paystack_result(p.pk, paid_data(p, **bad))
            self.assertEqual(Payment.objects.get(pk=p.pk).status, "failed")
        self.assertFalse(self.active())

    def test_failed_and_abandoned(self):
        apply_paystack_result(self.p.pk, {"status": "abandoned"})
        self.assertEqual(Payment.objects.get(pk=self.p.pk).status, "abandoned")
        self.assertFalse(self.active())

    def test_duplicate_payment_is_flagged(self):
        apply_paystack_result(self.p.pk, paid_data(self.p))
        p2 = Payment.objects.create(reference="STA-2", user=self.user, course=self.course, method="paystack", amount_kobo=self.course.amount_kobo)
        apply_paystack_result(p2.pk, paid_data(p2))
        self.assertEqual(Payment.objects.get(pk=p2.pk).flag, "duplicate_payment")

    def test_bank_transfer_needs_admin_confirmation(self):
        admin = User.objects.create_superuser("boss@x.com", "Passw0rd!x", full_name="Boss")
        b = Payment.objects.create(reference="STA-BT-1", user=self.user, course=self.course, method="bank", amount_kobo=self.course.amount_kobo)
        self.assertFalse(self.active())
        confirm_bank_payment(b.pk, admin)
        self.assertTrue(self.active())

    @override_settings(PAYSTACK_SECRET_KEY="sk_test_abc")
    def test_webhook_rejects_bad_signature(self):
        body = json.dumps({"event": "charge.success", "data": paid_data(self.p)})
        r = self.client.post("/api/payments/webhook/paystack/", body, content_type="application/json", HTTP_X_PAYSTACK_SIGNATURE="nope")
        self.assertEqual(r.status_code, 401)
        self.assertFalse(self.active())

    @override_settings(PAYSTACK_SECRET_KEY="sk_test_abc")
    def test_webhook_valid_signature_grants_access(self):
        body = json.dumps({"event": "charge.success", "data": paid_data(self.p)})
        sig = hmac.new(b"sk_test_abc", body.encode(), hashlib.sha512).hexdigest()
        with mock.patch("apps.payments.paystack.verify", return_value=paid_data(self.p)):
            r = self.client.post("/api/payments/webhook/paystack/", body, content_type="application/json", HTTP_X_PAYSTACK_SIGNATURE=sig)
        self.assertEqual(r.status_code, 200)
        self.assertTrue(self.active())


class AccessControlTests(TestCase):
    def setUp(self):
        self.course = Course.objects.create()
        m = Module.objects.create(course=self.course, title="W1", order=1)
        self.lesson = Lesson.objects.create(module=m, title="L1")
        self.user = User.objects.create_user("s@x.com", "Passw0rd!x", full_name="Stu Dent")
        self.c = APIClient()

    def test_anonymous_gets_401(self):
        self.assertEqual(self.c.get("/api/student/course/").status_code, 401)

    def test_unpaid_student_denied_course_content(self):
        self.c.force_login(self.user)
        self.assertEqual(self.c.get("/api/student/course/").status_code, 403)

    def test_student_cannot_reach_admin_api(self):
        self.c.force_login(self.user)
        for url in ("/api/admin/dashboard/", "/api/admin/students/", "/api/admin/payments/", "/api/admin/settings/"):
            self.assertEqual(self.c.get(url).status_code, 403, url)

    def test_active_student_can_complete_lesson_and_see_progress(self):
        Enrollment.objects.create(user=self.user, course=self.course, status="active")
        self.c.force_login(self.user)
        self.assertEqual(self.c.post(f"/api/student/lessons/{self.lesson.id}/complete/", {"completed": True}, format="json").status_code, 200)
        self.assertEqual(self.c.get("/api/student/dashboard/").json()["percent"], 100)


class EnrolmentGateTests(TestCase):
    """Reproduces the production 401/404 symptoms and pins the corrected behaviour."""
    def setUp(self):
        self.user = User.objects.create_user("p@x.com", "Passw0rd!x", full_name="Pay Er")
        self.c = APIClient()

    def test_anonymous_payment_is_401_not_404(self):
        for url in ("/api/payments/initialize/", "/api/payments/bank/"):
            self.assertEqual(self.c.post(url).status_code, 401, url)

    def test_no_published_course_is_a_clear_409(self):
        self.c.force_login(self.user)
        r = self.c.post("/api/payments/initialize/")
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.json()["error"]["code"], "enrolment_closed")
        Course.objects.create(is_published=False)
        self.assertEqual(self.c.post("/api/payments/bank/").status_code, 409)

    def test_site_reports_enrolment_open_flag(self):
        self.assertFalse(self.c.get("/api/site/").json()["enrolment_open"])
        Course.objects.create(is_published=True)
        self.assertTrue(self.c.get("/api/site/").json()["enrolment_open"])
