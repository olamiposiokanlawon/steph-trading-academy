from django.urls import path
from . import views as v

urlpatterns = [
    path("dashboard/", v.DashboardView.as_view()),
    path("course/", v.CourseContentView.as_view()),
    path("weeks/<int:module_id>/", v.WeekView.as_view()),
    path("lessons/<int:lesson_id>/complete/", v.CompleteLessonView.as_view()),
    path("resources/<int:resource_id>/download/", v.ResourceDownloadView.as_view()),
]
