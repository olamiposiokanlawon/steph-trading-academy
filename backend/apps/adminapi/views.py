from django.db.models import Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.academy.models import AcademySettings, ServiceOffer
from apps.academy.serializers import SettingsSerializer, ServiceOfferSerializer
from apps.core.permissions import IsAdminRole
from apps.courses.models import Course, Module, Lesson, Resource, LessonProgress
from apps.courses.serializers import CourseSerializer, ModuleSerializer, LessonSerializer, ResourceSerializer
from apps.enrollments.models import Enrollment, set_enrollment
from apps.payments import services
from apps.payments.models import Payment
from apps.testimonials.models import Testimonial, Accomplishment
from apps.testimonials.serializers import TestimonialSerializer, AccomplishmentSerializer
from apps.users.models import User


class AdminMixin:
    permission_classes = [IsAdminRole]
    parser_classes = [JSONParser, MultiPartParser, FormParser]


class ReorderMixin:
    @action(detail=False, methods=["post"])
    def reorder(self, request):
        ids = request.data.get("ids")
        if not isinstance(ids, list):
            raise ValidationError({"ids": ["Provide a list of ids."]})
        for i, pk in enumerate(ids, 1):
            self.get_queryset().filter(pk=pk).update(order=i)
        return Response({"ok": True})


class DashboardView(AdminMixin, APIView):
    def get(self, request):
        paid = Payment.objects.filter(status=Payment.SUCCESS)
        return Response({
            "students": User.objects.filter(role="student").count(),
            "active_students": Enrollment.objects.filter(status="active").count(),
            "pending_transfers": Payment.objects.filter(method="bank", status="pending").count(),
            "needs_review": Payment.objects.exclude(flag="").count(),
            "revenue": (paid.aggregate(t=Sum("amount_kobo"))["t"] or 0) / 100,
            "recent_payments": [{"id": p.id, "reference": p.reference, "student": p.user.full_name, "status": p.status,
                                 "amount": p.amount_kobo / 100, "created_at": p.created_at}
                                for p in Payment.objects.select_related("user")[:6]],
        })


class StudentViewSet(AdminMixin, viewsets.ViewSet):
    def _row(self, u, detail=False):
        e = Enrollment.objects.filter(user=u).first()
        total = Lesson.objects.filter(module__course__is_published=True, is_published=True).count()
        done = LessonProgress.objects.filter(user=u).count()
        d = {"id": u.id, "full_name": u.full_name, "email": u.email, "is_active": u.is_active, "date_joined": u.date_joined,
             "enrollment_status": e.status if e else "none", "progress": round(done / total * 100) if total else 0}
        if detail:
            d["payments"] = [{"reference": p.reference, "method": p.method, "status": p.status, "amount": p.amount_kobo / 100,
                              "created_at": p.created_at} for p in u.payments.all()]
            d["phone"] = getattr(getattr(u, "profile", None), "phone", "")
        return d

    def list(self, request):
        qs = User.objects.filter(role="student").order_by("-date_joined")
        q = request.query_params.get("search")
        if q:
            qs = qs.filter(Q(email__icontains=q) | Q(full_name__icontains=q))
        st = request.query_params.get("status")
        if st == "none":
            qs = qs.exclude(enrollments__isnull=False)
        elif st:
            qs = qs.filter(enrollments__status=st)
        from rest_framework.pagination import PageNumberPagination
        pg = PageNumberPagination()
        pg.page_size = 20
        page = pg.paginate_queryset(qs, request)
        return pg.get_paginated_response([self._row(u) for u in page])

    def retrieve(self, request, pk=None):
        return Response(self._row(get_object_or_404(User, pk=pk, role="student"), detail=True))

    @action(detail=True, methods=["post"])
    def access(self, request, pk=None):
        u = get_object_or_404(User, pk=pk, role="student")
        course = Course.objects.filter(is_published=True).first()
        if not course:
            raise ValidationError({"non_field_errors": ["Publish a course first."]})
        set_enrollment(u, course, bool(request.data.get("active")))
        return Response(self._row(u, detail=True))


class CourseViewSet(AdminMixin, viewsets.ModelViewSet):
    queryset = Course.objects.all().order_by("id")
    serializer_class = CourseSerializer
    pagination_class = None


class ModuleViewSet(AdminMixin, ReorderMixin, viewsets.ModelViewSet):
    serializer_class = ModuleSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Module.objects.all()
        c = self.request.query_params.get("course")
        return qs.filter(course_id=c) if c else qs


class LessonViewSet(AdminMixin, ReorderMixin, viewsets.ModelViewSet):
    serializer_class = LessonSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Lesson.objects.prefetch_related("resources")
        m = self.request.query_params.get("module")
        return qs.filter(module_id=m) if m else qs


class ResourceViewSet(AdminMixin, viewsets.ModelViewSet):
    queryset = Resource.objects.all()
    serializer_class = ResourceSerializer
    http_method_names = ["post", "delete"]

    def perform_destroy(self, instance):
        instance.file.delete(save=False)
        instance.delete()


class PaymentViewSet(AdminMixin, viewsets.ViewSet):
    def _row(self, p):
        return {"id": p.id, "reference": p.reference, "student": p.user.full_name, "email": p.user.email, "method": p.method,
                "status": p.status, "amount": p.amount_kobo / 100, "currency": p.currency, "channel": p.channel,
                "flag": p.flag, "failure_reason": p.failure_reason, "created_at": p.created_at, "paid_at": p.paid_at}

    def list(self, request):
        qs = Payment.objects.select_related("user")
        for k in ("status", "method"):
            if request.query_params.get(k):
                qs = qs.filter(**{k: request.query_params[k]})
        q = request.query_params.get("search")
        if q:
            qs = qs.filter(Q(reference__icontains=q) | Q(user__email__icontains=q) | Q(user__full_name__icontains=q))
        from rest_framework.pagination import PageNumberPagination
        pg = PageNumberPagination()
        pg.page_size = 20
        page = pg.paginate_queryset(qs, request)
        return pg.get_paginated_response([self._row(p) for p in page])

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        try:
            p = services.confirm_bank_payment(pk, request.user)
        except ValueError as e:
            raise ValidationError({"non_field_errors": [str(e)]})
        return Response(self._row(Payment.objects.select_related("user").get(pk=p.pk)))

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        try:
            p = services.reject_bank_payment(pk, request.user)
        except ValueError as e:
            raise ValidationError({"non_field_errors": [str(e)]})
        return Response(self._row(Payment.objects.select_related("user").get(pk=p.pk)))


class TestimonialViewSet(AdminMixin, viewsets.ModelViewSet):
    queryset = Testimonial.objects.all()
    serializer_class = TestimonialSerializer
    pagination_class = None


class SettingsView(AdminMixin, APIView):
    def get(self, request):
        return Response(SettingsSerializer(AcademySettings.load(), context={"request": request}).data)

    def patch(self, request):
        s = SettingsSerializer(AcademySettings.load(), data=request.data, partial=True, context={"request": request})
        s.is_valid(raise_exception=True)
        s.save()
        return Response(s.data)
class ServiceOfferViewSet(AdminMixin, ReorderMixin, viewsets.ModelViewSet):
    queryset = ServiceOffer.objects.all()
    serializer_class = ServiceOfferSerializer
    pagination_class = None


class AccomplishmentViewSet(AdminMixin, ReorderMixin, viewsets.ModelViewSet):
    queryset = Accomplishment.objects.all()
    serializer_class = AccomplishmentSerializer
    pagination_class = None