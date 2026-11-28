import os
from pathlib import Path
import dj_database_url
from dotenv import load_dotenv
from .envutils import clean_host, clean_origin, unique

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR.parent / ".env")
load_dotenv(BASE_DIR / ".env")


def env(key, default=None):
    return os.environ.get(key, default)


def env_list(key, default=""):
    return [x.strip() for x in env(key, default).split(",") if x.strip()]


DEBUG = env("DEBUG", "False").lower() == "true"
SECRET_KEY = env("SECRET_KEY")
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = "dev-only-insecure-key"
    else:
        raise RuntimeError("SECRET_KEY is required when DEBUG is False.")

ON_RENDER = env("RENDER", "").lower() == "true"   # Render sets RENDER=true on every service automatically
FRONTEND_URL = clean_origin(env("FRONTEND_URL", "http://localhost:5173"))
# Render also injects RENDER_EXTERNAL_HOSTNAME, so the service's own *.onrender.com host is always allowed.
ALLOWED_HOSTS = unique([clean_host(h) for h in env_list("ALLOWED_HOSTS", "localhost,127.0.0.1")] + [clean_host(env("RENDER_EXTERNAL_HOSTNAME", ""))])

INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
    "corsheaders", "rest_framework",
    "apps.core", "apps.users", "apps.academy", "apps.courses",
    "apps.enrollments", "apps.payments", "apps.testimonials", "apps.adminapi",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.core.middleware.NoStoreApiMiddleware",
]
ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates", "DIRS": [], "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages"]},
}]

_default_db = f"sqlite:///{BASE_DIR / 'db.sqlite3'}" if DEBUG else None
DATABASES = {"default": dj_database_url.config(default=_default_db, conn_max_age=600)}
if not DATABASES["default"]:
    raise RuntimeError("DATABASE_URL is required (e.g. postgres://user:pass@localhost:5432/steph_academy).")
if ON_RENDER and "sqlite" in DATABASES["default"].get("ENGINE", ""):
    # Render's disk is wiped on every deploy: SQLite there silently loses ALL data. Refuse to start instead.
    raise RuntimeError("DATABASE_URL is missing or invalid on Render; refusing to fall back to SQLite. Set DATABASE_URL to your Render PostgreSQL *Internal Database URL*.")

AUTH_USER_MODEL = "users.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]
PASSWORD_RESET_TIMEOUT = 60 * 60 * 2

LANGUAGE_CODE = "en-gb"
TIME_ZONE = "Africa/Lagos"
USE_I18N = True
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
# ---- File storage ----
# Render's filesystem is EPHEMERAL. Uploaded photos/PDFs survive restarts and redeploys only if you use either
#   (A) a Render Persistent Disk (set MEDIA_ROOT / PRIVATE_MEDIA_ROOT to paths under the disk mount), or
#   (B) S3-compatible object storage (Cloudflare R2, AWS S3, Backblaze B2...): set S3_BUCKET_PUBLIC etc. below.
MEDIA_URL = "/media/"                                   # public images only (logo, photos)
MEDIA_ROOT = Path(env("MEDIA_ROOT", str(BASE_DIR / "media")))
PRIVATE_MEDIA_ROOT = Path(env("PRIVATE_MEDIA_ROOT", str(BASE_DIR / "private_media")))  # course PDFs: never public
S3_BUCKET_PUBLIC = env("S3_BUCKET_PUBLIC", "")
S3_BUCKET_PRIVATE = env("S3_BUCKET_PRIVATE", "")
S3_PUBLIC_BASE_URL = clean_origin(env("S3_PUBLIC_BASE_URL", ""))       # e.g. https://pub-xxxx.r2.dev or https://media.yourdomain.com
S3_ENDPOINT_URL = env("S3_ENDPOINT_URL", "")                            # R2: https://<account-id>.r2.cloudflarestorage.com
S3_REGION = env("S3_REGION", "auto")
S3_ACCESS_KEY_ID = env("S3_ACCESS_KEY_ID", "")
S3_SECRET_ACCESS_KEY = env("S3_SECRET_ACCESS_KEY", "")
USE_S3_STORAGE = bool(S3_BUCKET_PUBLIC and S3_BUCKET_PRIVATE and S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY)
if USE_S3_STORAGE:
    STORAGES["default"] = {"BACKEND": "storages.backends.s3.S3Storage", "OPTIONS": {
        "bucket_name": S3_BUCKET_PUBLIC, "access_key": S3_ACCESS_KEY_ID, "secret_key": S3_SECRET_ACCESS_KEY,
        "endpoint_url": S3_ENDPOINT_URL or None, "region_name": S3_REGION, 
         "location": "project",
        "querystring_auth": False,
        "file_overwrite": False, "default_acl": None,
        "custom_domain": S3_PUBLIC_BASE_URL.replace("https://", "").replace("http://", "") or None}}
DATA_UPLOAD_MAX_MEMORY_SIZE = 30 * 1024 * 1024
MAX_RESOURCE_MB = 25

# ---- Security / cookies ----
SESSION_COOKIE_SAMESITE = env("COOKIE_SAMESITE", "Lax")
CSRF_COOKIE_SAMESITE = SESSION_COOKIE_SAMESITE
# Only for the custom-domain setup (app.example.com + api.example.com): COOKIE_DOMAIN=.example.com
SESSION_COOKIE_DOMAIN = CSRF_COOKIE_DOMAIN = env("COOKIE_DOMAIN") or None
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_AGE = 60 * 60 * 24 * 14
# Always include FRONTEND_URL: in the recommended same-origin setup the browser's Origin header is the FRONTEND address.
CSRF_TRUSTED_ORIGINS = unique([clean_origin(o) for o in env_list("CSRF_TRUSTED_ORIGINS", FRONTEND_URL)] + [FRONTEND_URL])
CORS_ALLOWED_ORIGINS = unique([clean_origin(o) for o in env_list("CORS_ALLOWED_ORIGINS", FRONTEND_URL)] + [FRONTEND_URL])
CORS_ALLOW_CREDENTIALS = True
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = env("SECURE_SSL_REDIRECT", "True").lower() == "true"
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REDIRECT_EXEMPT = [r"^api/health/$"]  # platform health checks must not be redirected

# ---- DRF ----
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["apps.core.auth.SessionAuth401"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser", "rest_framework.parsers.MultiPartParser", "rest_framework.parsers.FormParser"],
    "EXCEPTION_HANDLER": "apps.core.exceptions.api_exception_handler",
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.StandardPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle", "rest_framework.throttling.UserRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {"anon": "200/min", "user": "400/min", "auth": "10/min", "payments": "20/min"},
}

# ---- Paystack ----

def _clean_secret(v):
    """Render values often arrive with quotes, spaces or a trailing newline, which silently breaks 'Authorization: Bearer ...'."""
    return (v or "").strip().strip('"').strip("'").strip()


PAYSTACK_SECRET_KEY = _clean_secret(env("PAYSTACK_SECRET_KEY", ""))
PAYSTACK_PUBLIC_KEY = _clean_secret(env("PAYSTACK_PUBLIC_KEY", ""))

# ---- Email (any SMTP provider: Resend, Brevo, Mailgun, Postmark, Zoho...) ----
EMAIL_HOST = env("EMAIL_HOST", "")
if EMAIL_HOST:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_PORT = int(env("EMAIL_PORT", "587"))
    EMAIL_HOST_USER = env("EMAIL_HOST_USER", "")
    EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD", env("EMAIL_API_KEY", ""))
    EMAIL_USE_SSL = env("EMAIL_USE_SSL", "False").lower() == "true"            # port 465 = implicit SSL
    EMAIL_USE_TLS = env("EMAIL_USE_TLS", "True").lower() == "true" and not EMAIL_USE_SSL  # ports 587/2525 = STARTTLS
    EMAIL_TIMEOUT = int(env("EMAIL_TIMEOUT", "10"))  # Django's default is NO timeout: a blocked port hangs the worker until it is killed

else:
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"  # prints emails in the terminal
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", "Steph Trading Academy <no-reply@example.com>")

LOGGING = {"version": 1, "disable_existing_loggers": False,
           "handlers": {"console": {"class": "logging.StreamHandler"}},
           "root": {"handlers": ["console"], "level": "INFO"}}
