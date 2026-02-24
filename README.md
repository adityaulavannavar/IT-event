# Tech Event Quiz / Rounds App (Supabase + Vercel-ready)

## 🎯 Overview
Multi-round quiz/activity web app with an admin dashboard. This version uses **Supabase Postgres** (instead of a local SQLite file) so it can be **deployed** and handle **hundreds of concurrent users** reliably.

## ✨ Features
- ✅ Team registration + one submission per round
- ✅ Auto-checking MCQ and text answers (server-side)
- ✅ Admin dashboard (rankings, per-round details, manual score override, CSV export)
- ✅ Deployable on Vercel/Netlify (stateless app + managed DB)

## 📋 Prerequisites
- Node.js (v18+ recommended)
- A Supabase project

## 🧱 Supabase setup (required)

### 1) Create schema + seed data
In Supabase Dashboard → **SQL Editor**, run:
- `supabase/schema.sql`
- `supabase/seed.sql`

### 2) Environment variables
Create `backend/.env` locally (and set the same variables in your deployment provider):

```bash
SUPABASE_URL="https://<your-project-ref>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"
```

Important:
- **Never expose** the service role key in frontend code.
- The schema enables RLS; the backend uses the service role (which bypasses RLS).

## 🚀 Local development

### 1) Install dependencies
From repo root:

```bash
npm install
```

### 2) Start the server
The backend serves the frontend assets and the API.

```bash
npm start
```

### 3) Access
- **Team UI**: `http://localhost:5000`
- **Admin UI**: `http://localhost:5000/admin/admin.html`

## 🌍 Deployment (Vercel)
This repo includes `vercel.json` that routes all requests to `backend/server.js` (Express) and serves static frontend files from `frontend/`.

Steps:
1. Import the repo into Vercel.
2. Set environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy.

## 🔧 Customization

### Editing questions / answers / marks
Questions live in Supabase table `public.questions`.
- For `type = 'mcq'`, store `options` as a JSON array and `correct_answer` as the exact option string.
- For `type = 'text'`, store `correct_answer` as a JSON string array (example: `["High","high"]`).

### Changing per-round timer minutes
Update `public.round_timers.timer_minutes`.

## 🧪 Notes for ~500 concurrent users
- Use a managed DB (Supabase) and a stateless host (Vercel) so the app can scale horizontally.
- `/api/questions` is cached at the CDN for 60 seconds to reduce DB load.
- Consider protecting admin endpoints (admin “login” is currently only client-side).

## 🐛 Troubleshooting
### Questions not showing / API errors
- Confirm the SQL scripts were run (`supabase/schema.sql` then `supabase/seed.sql`)
- Confirm `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set
- Check deployment logs for the first failing request

# IT-event
