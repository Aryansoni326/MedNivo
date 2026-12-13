# MedNivo — Production Deployment Guide (Render + Supabase + Android APK)

MedNivo runs **100% publicly over HTTPS** with zero localhost dependencies:
- **Database:** Supabase PostgreSQL (Transaction Pooler `:6543` for app queries + Session Pooler `:5432` for Prisma migrations, with RLS enabled on all tables)
- **Backend API (`mednivo-api`):** Render Web Service (`https://mednivo-api.onrender.com`)
- **Marketing Website (`mednivo-website`):** Render Static Site (`https://mednivo-website.onrender.com`)
- **Pharmacy Software (`mednivo-pharmaos`):** Render Static Site (`https://mednivo-pharmaos.onrender.com`)
- **Patient App (`mednivo-discover`):** Render Static Site (`https://mednivo-discover.onrender.com`)

---

## 1. Supabase Setup (Click-by-Click)

1. Go to **https://supabase.com/dashboard** → **New project** (`MedNivo`, region **Singapore `ap-southeast-1`**).
2. Under **Data Access**, uncheck **Grant API access to new tables automatically** and keep **Enable RLS on new tables automatically** checked (Prisma connects directly over Postgres; the public Supabase Data API stays locked down).
3. Click **Connect** → **ORM** → **Prisma**:
   - Copy **`DATABASE_URL`** (Transaction pooler, port **`6543`**, ends with `?pgbouncer=true`).
   - Copy **`DIRECT_URL`** (Session pooler, port **`5432`**).
   - If your DB password contains special characters like `@`, URL-encode `@` as `%40`.
4. Run migrations and seed once from your machine:
   ```powershell
   pnpm --filter @mednivo/api db:deploy
   pnpm --filter @mednivo/api db:seed
   ```
5. Verify tables in **Supabase Dashboard → Table Editor** (`users`, `pharmacies`, `products`, `inventory_batches`, `prescriptions`, `fulfilment_plans`, `reservations`, `agent_executions`, `audit_logs`, `otp_codes`, `notifications`).

---

## 2. Render Blueprint Deploy (All 4 Services)

1. Push your repo to GitHub (`main` branch).
2. In **https://dashboard.render.com** → **New +** → **Blueprint** → select **`Aryansoni326/MedNivo`**.
3. Render automatically reads `render.yaml` and creates:
   - `mednivo-api` (Node Web Service, `healthCheckPath: /health`)
   - `mednivo-website` (Static Site, `VITE_DEFAULT_SURFACE=website`)
   - `mednivo-pharmaos` (Static Site, `VITE_DEFAULT_SURFACE=pharmaos`)
   - `mednivo-discover` (Static Site, `VITE_DEFAULT_SURFACE=discover`)
4. Enter these **`mednivo-api`** environment variables (**do NOT wrap values in double quotes `"`**):
   - `DATABASE_URL` = Supabase Transaction Pooler (`:6543/postgres?pgbouncer=true`)
   - `DIRECT_URL` = Supabase Session Pooler (`:5432/postgres`)
   - `GOOGLE_CLIENT_ID` = your OAuth 2.0 Client ID
   - `GOOGLE_CLIENT_SECRET` = your OAuth 2.0 Client Secret (`GOCSPX-...`)
   - `GEMINI_API_KEY` = from https://aistudio.google.com/apikey (used for Prescription OCR & Phase 7 Pharmacy AI Assistant)
   - `BREVO_API_KEY` *(recommended on Render free tier)* = Brevo HTTPS Email API key for real 4-digit Email OTP delivery
   - `EMAIL_FROM` = `MedNivo <yourverified@gmail.com>`
   - `DEMO_MODE` = `true` (enables `/admin/reset-demo` and on-screen Email OTP fallback if `BREVO_API_KEY` is unset)
   - `ENABLE_AGENT_TRACE_PUBLIC` = `true`

---

## 3. Google Cloud Console (OAuth Origins & Redirect URIs)

In **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID**:
- **Authorized JavaScript origins** *(no trailing slash)*:
  ```text
  http://localhost:3000
  http://localhost:3001
  http://localhost:3002
  https://mednivo-website.onrender.com
  https://mednivo-pharmaos.onrender.com
  https://mednivo-discover.onrender.com
  ```
- **Authorized redirect URIs**:
  ```text
  http://localhost:4000/auth/google/callback
  https://mednivo-api.onrender.com/auth/google/callback
  ```

---

## 4. Rebuild Android APK with Live HTTPS Discover URL

`apps/android-app/app/build.gradle` reads `DISCOVER_URL` via Gradle property or `MEDNIVO_DISCOVER_URL` env var (defaulting to `https://mednivo-discover.onrender.com`):

```powershell
cd apps/android-app
.\gradlew assembleRelease -PDISCOVER_URL="https://mednivo-discover.onrender.com"
```
Output APK: `apps/android-app/app/build/outputs/apk/release/app-release.apk`.

---

## 5. Troubleshooting

| Issue | Cause & Fix |
| :--- | :--- |
| **`P1001: Can't reach database server`** | Using Supabase Direct host (`db.<ref>.supabase.co`, IPv6-only) instead of the **IPv4 Session/Transaction Pooler** (`aws-0-...pooler.supabase.com`). Switch to the Pooler URLs. |
| **`P1013: scheme is not recognized`** | Surrounding double quotes `"` were pasted into Render's env value box. Remove quotes so the value starts directly with `postgresql://`. |
| **CORS blocked in browser** | Check `CORS_ORIGINS` on `mednivo-api` matches the exact `https://...onrender.com` URLs of your 3 Static Sites (no trailing `/`). |
| **Render Free Tier Cold Start (~30–50s)** | Free Web Services sleep after 15 min idle. **Before your judge demo**, open `https://mednivo-api.onrender.com/health` (or ping it every 10 min) so the instance stays warm. |
| **SSE events delayed/buffered** | `sseHub.ts` sends `X-Accel-Buffering: no`, `Cache-Control: no-cache, no-transform`, and `: heartbeat` every 15s so Render's reverse proxy flushes events immediately. |
| **SMTP Connection Timeout on Render** | Render Free Tier blocks outbound SMTP ports (`25`, `465`, `587`). Set `BREVO_API_KEY` (HTTPS port `443`) or keep `DEMO_MODE=true` for on-screen OTP preview. |
