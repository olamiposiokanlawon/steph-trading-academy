import sys
from django.core.management.base import BaseCommand
from apps.courses.bootstrap import bootstrap


class Command(BaseCommand):
    help = "Idempotent: settings row, one published course + 6 weeks, optional admin from ADMIN_EMAIL/ADMIN_PASSWORD. Safe on every deploy."

    def add_arguments(self, parser):
        parser.add_argument("--publish", action="store_true", help="Publish the existing course if none is published.")

    def handle(self, *a, **o):
        try:
            _, log = bootstrap(publish_existing=o["publish"])
        except Exception as e:  # never stop the web service from booting because of seeding
            self.stderr.write(f"bootstrap_academy failed (continuing to start): {e}")
            return
        for line in log:
            self.stdout.write(("! " if line.startswith("WARNING") else "- ") + line)
