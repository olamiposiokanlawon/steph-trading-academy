from django.contrib import admin
from .models import Course, Module, Lesson, Resource, LessonProgress
for m in (Course, Module, Lesson, Resource, LessonProgress):
    admin.site.register(m)
