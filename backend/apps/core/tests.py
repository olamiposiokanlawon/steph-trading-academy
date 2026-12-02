import os
from unittest import mock
from django.test import TestCase
from rest_framework.test import APIClient
from config.envutils import clean_host, clean_origin
from apps.courses.bootstrap import bootstrap, ensure_course
from apps.courses.models import Course, Module
from apps.users.models import User


class EnvCleaningTests(TestCase):
    def test_origins_and_hosts_are_normalised(self):
        self.assertEqual(clean_origin("steph.onrender.com/"), "https://steph.onrender.com")
        self.assertEqual(clean_origin("https://steph.onrender.com/admin/"), "https://steph.onrender.com")
        self.assertEqual(clean_origin('"http://localhost:5173/"'), "http://localhost:5173")
        self.assertEqual(clean_host("https://api.onrender.com/"), "api.onrender.com")
        self.assertEqual(clean_host("api.onrender.com"), "api.onrender.com")


class BootstrapTests(TestCase):
    def test_creates_one_published_course_and_is_idempotent(self):
        bootstrap(); bootstrap(); bootstrap()
        self.assertEqual(Course.objects.count(), 1)
        self.assertTrue(Course.objects.get().is_published)
        self.assertEqual(Module.objects.count(), 6)

    def test_never_creates_a_second_course_when_one_has_another_slug(self):
        Course.objects.create(slug="my-own-slug", is_published=False)
        _, log = ensure_course()
        self.assertEqual(Course.objects.count(), 1)
        self.assertFalse(Course.objects.get().is_published)
        self.assertTrue(any("NOT published" in l for l in log))

    def test_publish_flag_publishes_existing_course(self):
        Course.objects.create(slug="x", is_published=False)
        ensure_course(publish_existing=True)
        self.assertTrue(Course.objects.get().is_published)

    def test_admin_from_env_is_created_then_left_alone(self):
        env = {"ADMIN_EMAIL": "Boss@Example.com", "ADMIN_PASSWORD": "a-long-password-1"}
        with mock.patch.dict(os.environ, env):
            bootstrap(); bootstrap()
        u = User.objects.get(email="boss@example.com")
        self.assertEqual((u.role, u.is_staff, u.is_superuser), ("admin", True, True))
        self.assertEqual(User.objects.count(), 1)
        self.assertTrue(u.check_password("a-long-password-1"))
        with mock.patch.dict(os.environ, {**env, "ADMIN_PASSWORD": "another-long-password"}):
            bootstrap()  # no ADMIN_RESET_PASSWORD -> password unchanged
        u.refresh_from_db()
        self.assertTrue(u.check_password("a-long-password-1"))


class HealthAndCacheTests(TestCase):
    def test_health_is_public_and_api_is_no_store(self):
        r = APIClient().get("/api/health/")
        self.assertEqual(r.status_code, 200)
        self.assertIn("no-store", r["Cache-Control"])
        self.assertIn("course_published", r.json())

    def test_diagnostics_is_admin_only(self):
        s = User.objects.create_user("s@x.com", "Passw0rd!x", full_name="S")
        c = APIClient()
        self.assertEqual(c.get("/api/admin/diagnostics/").status_code, 401)
        c.force_login(s)
        self.assertEqual(c.get("/api/admin/diagnostics/").status_code, 403)
        a = User.objects.create_superuser("a@x.com", "Passw0rd!x", full_name="A")
        c.force_login(a)
        r = c.get("/api/admin/diagnostics/")
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("sk_", r.content.decode())
class ServicesAndProofTests(TestCase):
    def test_default_services_seeded_once_and_exposed_with_currency(self):
        from apps.academy.models import ServiceOffer
        bootstrap(); bootstrap()
        self.assertEqual(ServiceOffer.objects.count(), 3)
        got = {s["name"]: (float(s["price"]), s["currency"]) for s in APIClient().get("/api/site/").json()["services"]}
        self.assertEqual(got["One-on-One Class"], (100000.0, "NGN"))
        self.assertEqual(got["Group Mentorship / Strategy"], (250.0, "USD"))
        self.assertEqual(got["One-on-One Mentorship / Strategy"], (500.0, "USD"))

    def test_inactive_service_is_hidden_and_admin_edits_survive_bootstrap(self):
        from apps.academy.models import ServiceOffer
        bootstrap()
        ServiceOffer.objects.filter(name="One-on-One Class").update(is_active=False, price=120000)
        bootstrap()
        names = [s["name"] for s in APIClient().get("/api/site/").json()["services"]]
        self.assertNotIn("One-on-One Class", names)
        self.assertEqual(float(ServiceOffer.objects.get(name="One-on-One Class").price), 120000.0)

    def test_testimonial_needs_text_or_screenshot_and_accomplishments_are_public(self):
        from apps.testimonials.serializers import TestimonialSerializer
        from apps.testimonials.models import Accomplishment
        self.assertFalse(TestimonialSerializer(data={"name": "A", "text": ""}).is_valid())
        self.assertTrue(TestimonialSerializer(data={"name": "A", "text": "Great"}).is_valid())
        Accomplishment.objects.create(title="Hosted a workshop", is_published=True)
        Accomplishment.objects.create(title="Hidden", is_published=False)
        titles = [a["title"] for a in APIClient().get("/api/site/").json()["accomplishments"]]
        self.assertEqual(titles, ["Hosted a workshop"])

    def test_admin_api_for_services_and_accomplishments_is_admin_only(self):
        c = APIClient()
        for url in ("/api/admin/services/", "/api/admin/accomplishments/"):
            self.assertEqual(c.get(url).status_code, 401)
        c.force_login(User.objects.create_user("s@x.com", "Passw0rd!x", full_name="S"))
        for url in ("/api/admin/services/", "/api/admin/accomplishments/"):
            self.assertEqual(c.get(url).status_code, 403)
