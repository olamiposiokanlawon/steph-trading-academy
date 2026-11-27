import mimetypes
from django.db.models import Count
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.core.permissions import HasCourseAccess
from apps.enrollments.models import Enrollment
from apps.payments.models import Payment
from .models import Course, Module, Lesson, Resource, LessonProgress


def _course_for(user):
    e = Enrollment.objects.filter(user=user, status=Enrollment.ACTIVE, course__is_published=True).select_related("course").first()
    return e.course if e else None


def _modules_payload(user, course):
    done = set(LessonProgress.objects.filter(user=user, lesson__module__course=course).values_list("lesson_id", flat=True))
    out, total, completed = [], 0, 0
    for m in course.modules.prefetch_related("lessons"):
        lessons = [l for l in m.lessons.all() if l.is_published]
        c = sum(1 for l in lessons if l.id in done)
        total += len(lessons)
        completed += c
        out.append({"id": m.id, "title": m.title, "description": m.description, "order": m.order,
                    "lesson_count": len(lessons), "completed_count": c,
                    "percent": round(c / len(lessons) * 100) if lessons else 0,
                    "lessons": [{"id": l.id, "title": l.title, "completed": l.id in done} for l in lessons]})
    return out, (round(completed / total * 100) if total else 0), total, completed


class DashboardView(APIView):
    def get(self, request):
        course = _course_for(request.user)
        if not course:
            last = Payment.objects.filter(user=request.user).order_by("-created_at").first()
            return Response({"access": False, "payment": {"status": last.status, "method": last.method, "reference": last.reference} if last else None})
        modules, percent, total, completed = _modules_payload(request.user, course)
        nxt = None
        for m in modules:
            for l in m["lessons"]:
                if not l["completed"]:
                    nxt = {"module_id": m["id"], "lesson_id": l["id"], "title": l["title"], "week": m["order"]}
                    break
            if nxt:
                break
        return Response({"access": True, "course": {"title": course.title, "description": course.description},
                         "percent": percent, "total_lessons": total, "completed_lessons": completed,
                         "modules": modules, "next": nxt})


class CourseContentView(APIView):
    permission_classes = [HasCourseAccess]

    def get(self, request):
        course = _course_for(request.user)
        modules, percent, total, completed = _modules_payload(request.user, course)
        return Response({"course": {"title": course.title}, "percent": percent, "modules": modules})


class WeekView(APIView):
    permission_classes = [HasCourseAccess]

    def get(self, request, module_id):
        course = _course_for(request.user)
        m = get_object_or_404(Module, pk=module_id, course=course)
        done = set(LessonProgress.objects.filter(user=request.user, lesson__module=m).values_list("lesson_id", flat=True))
        lessons = []
        for l in m.lessons.filter(is_published=True).prefetch_related("resources"):
            lessons.append({"id": l.id, "title": l.title, "description": l.description, "video_url": l.video_url,
                            "completed": l.id in done,
                            "resources": [{"id": r.id, "title": r.title, "url": f"/api/student/resources/{r.id}/download/"} for r in l.resources.all()]})
        mods = list(course.modules.values("id", "title", "order"))
        return Response({"module": {"id": m.id, "title": m.title, "description": m.description, "order": m.order},
                         "lessons": lessons, "all_modules": mods})


class CompleteLessonView(APIView):
    permission_classes = [HasCourseAccess]

    def post(self, request, lesson_id):
        course = _course_for(request.user)
        lesson = get_object_or_404(Lesson, pk=lesson_id, module__course=course, is_published=True)
        if request.data.get("completed", True):
            LessonProgress.objects.get_or_create(user=request.user, lesson=lesson, defaults={"completed_at": timezone.now()})
        else:
            LessonProgress.objects.filter(user=request.user, lesson=lesson).delete()
        _, percent, _, _ = _modules_payload(request.user, course)
        return Response({"completed": bool(request.data.get("completed", True)), "percent": percent})


class ResourceDownloadView(APIView):
    permission_classes = [HasCourseAccess]

    def get(self, request, resource_id):
        course = _course_for(request.user)
        r = get_object_or_404(Resource, pk=resource_id, lesson__module__course=course, lesson__is_published=True)
        ctype = mimetypes.guess_type(r.file.name)[0] or "application/octet-stream"
        return FileResponse(r.file.open("rb"), as_attachment=True, filename=r.file.name.split("/")[-1], content_type=ctype)
