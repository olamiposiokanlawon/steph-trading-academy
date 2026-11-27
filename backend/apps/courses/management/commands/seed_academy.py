from django.core.management.base import BaseCommand
from apps.courses.bootstrap import ensure_course
from apps.academy.models import AcademySettings


class Command(BaseCommand):
    help = "Backwards-compatible alias: idempotent course/weeks/settings seed (use bootstrap_academy in production)."

    def add_arguments(self, parser):
        parser.add_argument("--publish", action="store_true")

    def handle(self, *a, **o):
        AcademySettings.load()
        _, log = ensure_course(o["publish"])
        for line in log:
            self.stdout.write(line)
        self.stdout.write(self.style.SUCCESS("Done. This command is safe to run repeatedly."))
