from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views as v
from .diagnostics import DiagnosticsView

router = DefaultRouter()
router.register("students", v.StudentViewSet, basename="admin-students")
router.register("courses", v.CourseViewSet, basename="admin-courses")
router.register("modules", v.ModuleViewSet, basename="admin-modules")
router.register("lessons", v.LessonViewSet, basename="admin-lessons")
router.register("resources", v.ResourceViewSet, basename="admin-resources")
router.register("payments", v.PaymentViewSet, basename="admin-payments")
router.register("testimonials", v.TestimonialViewSet, basename="admin-testimonials")
router.register("services", v.ServiceOfferViewSet, basename="admin-services")
router.register("accomplishments", v.AccomplishmentViewSet, basename="admin-accomplishments")

urlpatterns = [path("dashboard/", v.DashboardView.as_view()), path("settings/", v.SettingsView.as_view()), path("diagnostics/", DiagnosticsView.as_view())] + router.urls
