from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.courses.models import Course
from apps.testimonials.models import Testimonial, Accomplishment
from apps.testimonials.serializers import TestimonialSerializer, AccomplishmentSerializer
from .models import AcademySettings, ServiceOffer
from .serializers import PublicSettingsSerializer, ServiceOfferSerializer


class PublicSiteView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        course = Course.objects.filter(is_published=True).prefetch_related("modules__lessons").first()
        data = {"settings": PublicSettingsSerializer(AcademySettings.load(), context={"request": request}).data, "course": None}
        if course:
            data["course"] = {
                "title": course.title, "slug": course.slug, "description": course.description,
                "price": float(course.current_price), "early_bird_price": float(course.early_bird_price),
                "regular_price": float(course.regular_price), "promo_active": course.promo_active,
                "early_bird_active": course.early_bird_active,
                "early_bird_ends_at": course.early_bird_ends_at.isoformat() if course.early_bird_ends_at else None,
                "server_time": timezone.now().isoformat(),
                "duration_weeks": course.duration_weeks,
                "modules": [{"id": m.id, "title": m.title, "description": m.description,
                             "lessons": [l.title for l in m.lessons.all() if l.is_published]} for m in course.modules.all()],
            }
        data["enrolment_open"] = course is not None

        data["testimonials"] = TestimonialSerializer(
            Testimonial.objects.filter(is_published=True),
            many=True,
            context={"request": request},
        ).data

        data["accomplishments"] = AccomplishmentSerializer(
            Accomplishment.objects.filter(is_published=True),
            many=True,
            context={"request": request},
        ).data

        data["services"] = ServiceOfferSerializer(
            ServiceOffer.objects.filter(is_active=True),
            many=True,
        ).data

        return Response(data)