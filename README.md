# Steph Trading Academy — full-stack application

> **Deploying on Render? Read `DEPLOY_RENDER.md` first** (same-origin `/api` proxy, persistent uploads, no-Shell bootstrap, System check page).

React (Vite + React Router) frontend · Django + Django REST Framework backend · PostgreSQL · Paystack · SMTP email.

```
steph-trading-academy/
  frontend/   React app (public site, student portal, admin panel)
  backend/    Django API (users, academy, courses, enrollments, payments, testimonials, adminapi)
  .env.example
```

## Important: honest status
This project was written without the ability to install packages or run servers, so **nothing has been executed yet**
(Python files compile; the JS import graph was checked). Expect to fix a few small errors on first run, and run the
included tests (`python manage.py test`) before taking real payments. Test Paystack in **test mode** first.

## 1. Prerequisites
Python 3.11+, Node 18+, PostgreSQL 14+ (or any Postgres URL from Neon/Supabase/Render).

## 2. Configure `.env`
```bash
cp .env.example .env              # backend + shared settings (project root)
cp .env.example frontend/.env     # keep only VITE_* lines in this one
```
Set at least `SECRET_KEY` (long random string), `DATABASE_URL`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`.

## 3. PostgreSQL
```bash
createdb steph_academy            # or create via pgAdmin; then put the URL in DATABASE_URL
```
(With `DEBUG=True` and no `DATABASE_URL`, SQLite is used for a quick try-out.)

## 4. Backend: install, migrate, admin account
```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations users academy courses enrollments payments testimonials   # first time only; commit the generated files
python manage.py migrate
python manage.py seed_academy                          # creates the course, six empty weeks and the settings row
python manage.py createsuperuser                       # this account is the academy ADMIN (role=admin)
python manage.py test                                  # payment, access-control and permission tests
python manage.py runserver                             # http://localhost:8000
```

## 5. Frontend
```bash
cd frontend
npm install
npm run dev                                            # http://localhost:5173 (proxies /api and /media to Django)
```
Admin panel: http://localhost:5173/admin/login — log in with the superuser, then:
**Settings** (photos, logo, colours, social links, Telegram, WhatsApp, email, bank details) →
**Course** (prices, promo switch) → **Modules & lessons** (add lessons, video URLs, PDFs).

## 6. Paystack
1. Create a Paystack account → Settings → API Keys & Webhooks. Copy the **test** keys into `.env`.
2. Webhook URL: `https://YOUR-API-DOMAIN/api/payments/webhook/paystack/` (Paystack cannot reach localhost; use a tunnel such as ngrok to test it locally).
3. Flow: Enrol → server creates the transaction (amount is always read from the Course in the database) → customer pays on Paystack's hosted page →
   returns to `/payment/callback` → server verifies with Paystack's API (reference, amount, currency, status, customer email) → access granted → success page.
   The webhook (HMAC-SHA512 verified, then re-verified via API) is the safety net if the customer closes the tab.
4. Go live: switch to `sk_live_` / `pk_live_` keys after a full test-mode run. The secret key is only ever on the server.
Handled: cancelled/abandoned/failed payments, retry, duplicate payments (flagged `duplicate_payment` for refund), amount/currency/email mismatch
(never grants access; flagged `needs_review`), repeated references (idempotent), network failure at verification (shows "still confirming", safe to retry).

## 7. Email
Any SMTP provider works (Resend, Brevo, Mailgun, Postmark, Zoho…). Set `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`
and verify your sending domain (SPF/DKIM) with the provider. With `EMAIL_HOST` empty, emails print in the backend terminal.
Sent: payment confirmation, welcome (with portal link), password reset, bank-transfer-not-confirmed.

## 8. Test the flows
- **Card:** /enrol → register → Pay → Paystack test card → success page → /student/dashboard shows Week 1–6.
- **Bank transfer:** /enrol → Bank transfer → note reference → Admin → Payments → Confirm → student gets access + emails.
- **Failure:** cancel on the Paystack page → /payment/failed → "Try again".
- **Learning:** Admin adds a lesson + video URL + PDF → student opens Week → watches → "Mark as complete" → progress updates.
- **Security:** a student visiting /admin sees "Access denied"; every `/api/admin/*` call returns 403 for non-admins (covered by tests).

## 9. Deploy (example: Render/Railway + Vercel/Netlify)
- Backend: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`, start with
  `gunicorn config.wsgi`. Set env vars (`DEBUG=False`, `ALLOWED_HOSTS`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, keys, DB, email).
- Frontend: `npm run build`, deploy `frontend/dist`, SPA fallback to `index.html`. Set `VITE_API_URL` to the API origin.
- **Cookies/CSRF:** session cookies work best when site and API share a parent domain (`stephacademy.com` + `api.stephacademy.com`), `COOKIE_SAMESITE=Lax`.
  Fully separate domains need `COOKIE_SAMESITE=None` (HTTPS only). Alternatively proxy `/api` through the frontend host.
- **Uploaded files:** `media/` (logo, photos) and `private_media/` (course PDFs) need a **persistent disk** or object storage (S3/R2 via django-storages).
  Course PDFs are never public: they stream only to students with active access.
- **Videos:** use a host with domain restrictions (Bunny Stream, Vimeo Pro, Cloudflare Stream). Unlisted YouTube links are convenient but can be shared.
- **SEO:** page titles, descriptions, Open Graph/Twitter tags, canonical URLs, JSON-LD are set per page and `robots.txt`/`sitemap.xml` are in `frontend/public`
  (replace YOUR-DOMAIN.com). Because this is a client-rendered SPA, social-media link previews read only the defaults in `index.html`;
  use a prerender service (e.g. Netlify/Vercel prerendering) if rich previews per page matter.

## Architecture notes
- Auth: Django session cookies (HttpOnly) + CSRF token; passwords hashed by Django (PBKDF2). No tokens in localStorage.
- Roles: `User.role` = student | admin. Admin API requires role=admin on the server; the UI guard is cosmetic.
- Errors: every API error returns `{"error": {"code", "message", "fields"}}`; the frontend shows friendly messages, never raw errors.
- Rate limits: login/register/reset 10/min, payment endpoints 20/min, general 200–400/min.
- Content you must supply: see `What's still needed` in the chat summary (photos, logo, colours, links, bank details, policies, testimonials, videos, PDFs).
