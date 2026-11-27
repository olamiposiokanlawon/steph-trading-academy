# Deploying on Render — the reliable setup (no paid Shell needed)

## Why logins kept failing (root cause, from the code)
Your frontend (`steph-trading-academy-2.onrender.com`) and backend (`steph-trading-academy-1.onrender.com`) are **two different sites**:
`onrender.com` is on the browser Public Suffix List, so every Render service counts as its own site.
The login cookie is set by the backend and must be sent back by the frontend's JavaScript = a **third-party (cross-site) cookie**.
- `SameSite=Lax` (the default) → the browser never sends it on those requests → `401 Authentication credentials were not provided`.
- `SameSite=None; Secure` → works only until the browser blocks third-party cookies (Safari always, Chrome progressively, most phones).
  That is exactly why it behaves differently per browser/device and "login 200, then 401".
Changing cookie settings again cannot fix this. The fix is to make the browser see **one site**: the static site forwards `/api/*` to Django.

## The fix, step by step

### 1. Push the code
```bash
cd steph-trading-academy
git add -A
git commit -m "Same-origin API proxy, bootstrap, storage, diagnostics"
git push
```
Check `backend/apps/*/migrations/` is in the repo (they must be committed; `.gitignore` does not exclude them).

### 2. Backend web service (Render → backend → Settings)
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
- Start Command: `python manage.py migrate --noinput && python manage.py bootstrap_academy && gunicorn config.wsgi --bind 0.0.0.0:$PORT`
- Health Check Path: `/api/health/`
- Environment (names exactly; see `.env.example` for all):

| Variable | Value |
|---|---|
| `DATABASE_URL` | the PostgreSQL **Internal Database URL** (Render DB page → Connections) |
| `SECRET_KEY` | your generated key |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `steph-trading-academy-1.onrender.com` |
| `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | `https://steph-trading-academy-2.onrender.com` (https, no trailing slash) |
| `COOKIE_SAMESITE` | `Lax` (change it back from `None`) |
| `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY` | both `sk_test_`/`pk_test_` while testing, both `sk_live_`/`pk_live_` for real |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` (10+ chars), `ADMIN_NAME` | creates your admin on the next start. No Shell. |
| `PUBLISH_COURSE` | `true` for the first deploy only (publishes an existing unpublished course) |

Delete duplicate keys. The code now also cleans stray slashes/missing `https://` and always allows its own Render hostname.
The app refuses to start on Render if it would fall back to SQLite (that would silently lose data on every deploy).

### 3. Frontend static site (Render → static site)
- Root Directory `frontend` · Build `npm install && npm run build` · Publish Directory `dist`
- Environment: **delete `VITE_API_URL`** (or leave it empty). Set `VITE_SITE_URL=https://steph-trading-academy-2.onrender.com`.
- Redirects/Rewrites (order matters, drag to reorder):
  1. Source `/api/*` → Destination `https://steph-trading-academy-1.onrender.com/api/*` → Action **Rewrite**
  2. Source `/*` → Destination `/index.html` → Action **Rewrite** (you already have this one; it must stay LAST)
- Then **Manual Deploy → Clear build cache & deploy** (Vite bakes env vars in at build time).

### 4. Uploads that survive redeploys — choose ONE
**A. Render Persistent Disk (simplest; paid instance).** Backend → Disks → Add Disk: mount path `/var/data`, 1–2 GB.
Add env vars `MEDIA_ROOT=/var/data/media` and `PRIVATE_MEDIA_ROOT=/var/data/private_media`.
Notes: only one instance; deploys are not zero-downtime; disk data is not on a free tier.
**B. S3-compatible storage (best long-term).** e.g. Cloudflare R2 (free tier): create two buckets (public images, private PDFs), enable public access
(r2.dev URL or custom domain) on the public one only, create an API token, then set
`S3_BUCKET_PUBLIC`, `S3_BUCKET_PRIVATE`, `S3_PUBLIC_BASE_URL`, `S3_ENDPOINT_URL`, `S3_REGION=auto`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
Photos then live at the bucket URL; PDFs are private and streamed only to students with active access.
Either way: **re-upload your photos once afterwards** (the old files on the temporary disk are gone).
Text settings, prices, course and students live in PostgreSQL and are unaffected by redeploys.

### 5. Verify (in this order)
1. `https://steph-trading-academy-2.onrender.com/api/health/` shows JSON → the proxy works. If you get the website instead, rewrite #1 is missing/after `/*`.
2. Same JSON shows `"course_published": true`.
3. Log in at `https://steph-trading-academy-2.onrender.com/admin/login`. In Chrome DevTools → Network, `/api/...` requests are on the *frontend* host;
   Application → Cookies shows `sessionid` for the frontend host. Reload: still logged in.
4. Admin → **System check**: every row `ok`. It tells you which DB you are on, whether the course is published,
   whether saved images exist on storage, cookie settings, Paystack mode and the exact webhook URL.
5. Upload a photo, Manual Deploy the backend, reload: photo still there.
6. Enrol with a Paystack test card, then a bank transfer and Confirm it in Admin → Payments.

### URLs
- React admin panel (use this): `https://steph-trading-academy-2.onrender.com/admin/login`
- Django built-in admin (backup, superusers only): `https://steph-trading-academy-1.onrender.com/django-admin/`
- API health: `/api/health/` · Backend root `/` returning 404 is normal.

### Paystack
- Webhook URL (call the **backend directly**): `https://steph-trading-academy-1.onrender.com/api/payments/webhook/paystack/`
  Paste it in Paystack → Settings → API Keys & Webhooks, separately for Test and Live mode.
- The callback is set per transaction to `FRONTEND_URL/payment/callback`; nothing to configure.
- Never paste secret keys in chat; only in Render's Environment tab. Rotate any key you have already shared.

### Alternative if you buy a domain
`app.yourdomain.com` (static) + `api.yourdomain.com` (backend) are same-site. Set `VITE_API_URL=https://api.yourdomain.com`,
`COOKIE_DOMAIN=.yourdomain.com`, `COOKIE_SAMESITE=Lax`, and update `FRONTEND_URL`/`CORS_ALLOWED_ORIGINS`/`CSRF_TRUSTED_ORIGINS`.
