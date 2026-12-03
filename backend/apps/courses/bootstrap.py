"""Idempotent production bootstrap: safe to run on EVERY deploy (no Render Shell needed)."""
import os
from apps.academy.models import AcademySettings, ServiceOffer
from apps.users.models import User, StudentProfile
from .models import Course, Module

WEEKS = [
    ("Introduction to Forex Trading", "How the forex market works, who trades it and the key terms you need."),
    ("Account Opening & Broker Setup", "Choose a broker and open your account with guided support."),
    ("MT5 Installation & Setup", "Install MetaTrader 5 and get comfortable with the platform."),
    ("Currency Pairs & Market Movements", "Understand pairs, pips, spreads and what moves prices."),
    ("Technical Analysis & Chart Reading", "Read charts, spot structure and apply common analysis tools."),
    ("Risk Management & Trading Psychology", "Protect your capital and build disciplined habits."),
]
TRUE = ("1", "true", "yes", "on")


def flag(name):
    return os.environ.get(name, "").strip().lower() in TRUE


def ensure_course(publish_existing=False):
    """Never creates a second course. Creates+publishes one only when NO course exists."""
    log = []
    published = Course.objects.filter(is_published=True).order_by("id").first()
    course = published or Course.objects.order_by("id").first()
    if course is None:
        course = Course.objects.create(description="A structured 6-week forex training programme: fundamentals, MT5, chart reading and risk management.", is_published=True)
        log.append(f"Created and published course '{course.title}'.")
    elif not published:
        if publish_existing:
            course.is_published = True
            course.save(update_fields=["is_published"])
            log.append(f"Published existing course '{course.title}'.")
        else:
            log.append(f"WARNING: course '{course.title}' exists but is NOT published, so enrolment is closed. Tick 'Published' in Admin > Course, or set PUBLISH_COURSE=true for one deploy.")
    else:
        log.append(f"Course '{course.title}' is already published (no change).")
    if not course.modules.exists():
        for i, (t, d) in enumerate(WEEKS, 1):
            Module.objects.create(course=course, title=f"Week {i} — {t}", description=d, order=i)
        log.append("Created the six empty weekly modules.")
    return course, log


def ensure_admin():
    email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    pw = os.environ.get("ADMIN_PASSWORD", "")
    if not email or not pw:
        return ["Admin: ADMIN_EMAIL / ADMIN_PASSWORD not set, skipped."]
    if len(pw) < 10:
        return ["Admin: ADMIN_PASSWORD must be at least 10 characters, skipped."]
    user = User.objects.filter(email__iexact=email).first()
    if user is None:
        user = User.objects.create_superuser(email=email, password=pw, full_name=os.environ.get("ADMIN_NAME", "Academy Admin"))
        StudentProfile.objects.get_or_create(user=user)
        return [f"Admin: created admin account {email}."]
    changed = []
    for field, want in (("role", "admin"), ("is_staff", True), ("is_superuser", True), ("is_active", True)):
        if getattr(user, field) != want:
            setattr(user, field, want)
            changed.append(field)
    if flag("ADMIN_RESET_PASSWORD"):
        user.set_password(pw)
        changed.append("password")
    if changed:
        user.save()
    return [f"Admin: {email} exists" + (f"; updated {', '.join(changed)}." if changed else "; no change.")]

DEFAULT_SERVICES = [  # (name, description, price, currency, note, order)
    ("One-on-One Class", "A private one-on-one class with Steph.", 100000, "NGN", "", 1),
    ("Group Mentorship / Strategy", "Mentorship and strategy sessions in a group.", 250, "USD", "Group", 2),
    ("One-on-One Mentorship / Strategy", "Private mentorship and strategy sessions with Steph.", 500, "USD", "One-on-one", 3),
]


def ensure_services():
    created = 0

    for name, desc, price, cur, note, order in DEFAULT_SERVICES:
        service, was_created = ServiceOffer.objects.get_or_create(
            name=name,
            defaults={
                "description": desc,
                "price": price,
                "currency": cur,
                "note": note,
                "order": order,
                "is_active": True,
            },
        )

        if was_created:
            print(f"CREATED SERVICE: {name}")
            created += 1
        else:
            print(f"SERVICE EXISTS: {name} | active={service.is_active}")

            if not service.is_active:
                service.is_active = True
                service.save(update_fields=["is_active"])
                print(f"ACTIVATED SERVICE: {name}")

    print(f"SERVICE BOOTSTRAP COMPLETE: created={created}")
    return [f"Services: created {created} missing service(s)."]
    
def bootstrap(publish_existing=False):
    AcademySettings.load()
    course, log = ensure_course(publish_existing or flag("PUBLISH_COURSE"))
    return course, log + ensure_services() + ensure_admin()
