# CoastWatch: Demo Script & Netlify Deployment

## How it fits together

```
Browser (React + Vite)  ──/api/*──▶  Express API  ──▶  Supabase Postgres  (reports, incidents, social posts,
                                         │                                  notifications, audit log)
                                         ├──▶  Supabase Storage  (evidence photos, bucket "evidence")
                                         └──▶  AI classifier  (Python FastAPI service locally if running,
                                                               otherwise the same keyword model in-process)
```

- **Locally**, the API runs on port 4000 and Vite proxies `/api` to it.
- **On Netlify**, the same Express app runs as a Netlify Function (`netlify/functions/api.ts`);
  `netlify.toml` rewrites `/api/*` to it. No frontend changes needed.
- Supabase project: **coastwatch** (`deikpgcunefzmrrspwsu`, region ap-south-1).
  Schema: `supabase/migrations/20261204000000_coastwatch_initial_schema.sql`.
- On first request against empty tables, the API seeds the demo data (15 reports, 3 incidents, 10 social posts).

---

## Run locally

Once only:

```bash
npm install
npm run build --workspace=@coastwatch/contracts
py -m pip install -r apps/ai/requirements.txt
```

`apps/api/.env` must contain `SUPABASE_URL` and `SUPABASE_ANON_KEY` (see `.env.example`).

Then, in three terminals from the project root:

```bash
py -m uvicorn apps.ai.main:app --port 8000
```

```bash
npm run dev --workspace=@coastwatch/api
```

```bash
npm run dev --workspace=@coastwatch/web
```

Open http://localhost:3000. The Python service is optional; without it the API classifies in-process.

---

## Reset demo data before presenting

Supabase Dashboard → **SQL Editor** → run `supabase/reset-demo-data.sql`
(truncates all CoastWatch tables). Reload the site: the API re-seeds the original demo data.

---

## Demo script (about 7 minutes)

Tip: open the site in **two windows** side by side, one as the citizen and one as the reviewer.
The map, KPIs and notification bell refresh every 15 seconds.

1. **The problem (30s).** Coastal hazards (floods, surges, oil spills) get reported in scattered
   ways. CoastWatch collects citizen reports and social signals, triages them with AI, and gives
   authorities one verified picture.

2. **Map & Explorer (1 min).** Show the KPI cards and the markers along the Chennai coast.
   Filter by hazard type and search. Click a marker, then **Inspect Dossier** for the full record.

3. **Submit a report, the live moment (1.5 min).** Go to *Submit Report*:
   - Title: `Oil sheen spreading near Elliot's Beach`
   - Category: Oil Spill · Severity: **Critical**
   - Description: `Dark oily slick and a strong petroleum smell near the fishing boats. Tar balls washing up.`
   - Click **Use Browser Geolocation** or type `13.0003`, `80.2717`, `Elliot's Beach`
   - Optionally attach a photo. It's stored in Supabase Storage.
   - **Transmit Hazard Report**, then **View on map**. Point out the new marker, the AI tag
     (oil spill, ~90% confidence, with the matched keywords), and the KPI counts going up.
   - Open the **bell**: a *High Priority Hazard* alert was raised for reviewers.
   - Optional: show the row in the Supabase dashboard (Table Editor → `reports`).

4. **Reviewer Queue (1 min).** Switch the role dropdown to *Reviewer*. The new report is ranked by
   priority score, with the reasons listed (critical severity, AI confidence, GPS, photo).
   Move it to *Under Review*, then *Verified*, giving a reason. Show the audit timeline.

5. **Incident Clusters (1.5 min).** Open an incident and review the linked reports, social posts and
   **suggested matches** (scored by hazard type, distance and time). Link a report, change the
   incident status, then press **Public Broadcast**: pick SMS, a language and a radius.
   Note: broadcasts are logged and audited; no SMS gateway is connected in the prototype.

6. **Social Signals & CSV (1 min).** Charts of social posts by hazard. Download the CSV template,
   paste it, **Preview** (validation, duplicate and formula-injection checks), then **Commit**.

7. **Wrap-up (30s).** Mention: explainable AI, a human always confirms, full audit trail, open
   data stack (React, Express, Supabase, FastAPI).

### Honest limitations to mention if asked
- No real login; roles come from the dropdown.
- The AI is an explainable keyword model, not a trained ML model.
- Broadcasts are simulated (logged, not sent).
- The demo database allows public read, insert and update through the API (see RLS policies), which is fine for a demo.
  For production, add authentication and switch the API to a Supabase secret key with stricter policies.

---

## Deploy to Netlify

The repo is already configured (`netlify.toml`). Netlify builds the frontend and the API function.

### Option A: from GitHub (recommended)
1. Commit and push this project to GitHub (`origin` = `github.com/Raindrafts/coastWatch`).
2. Go to https://app.netlify.com → **Add new site → Import an existing project → GitHub** and
   pick the repository.
3. Build settings are read from `netlify.toml`. Leave *Base directory* empty. You should see:
   - Build command: `npm run build --workspace=@coastwatch/contracts && npm run build --workspace=@coastwatch/web`
   - Publish directory: `apps/web/dist`
   - Functions directory: `netlify/functions`
4. Before the first deploy (or after, then redeploy), go to **Site configuration → Environment
   variables** and add:

   | Key | Value |
   |---|---|
   | `SUPABASE_URL` | `https://deikpgcunefzmrrspwsu.supabase.co` |
   | `SUPABASE_ANON_KEY` | the publishable key from Supabase → Project Settings → API Keys (`sb_publishable_…`) |

   Scope: All (or at least *Functions*).
5. **Deploy site**. Then check `https://<your-site>.netlify.app/api/health`. It should show
   `"database":"supabase"` and `"storage":"supabase-storage"`.

Every push to `main` redeploys automatically.

### Option B: Netlify CLI (no GitHub needed)

```bash
npx netlify-cli login
```

```bash
npx netlify-cli init
```

```bash
npx netlify-cli env:set SUPABASE_URL https://deikpgcunefzmrrspwsu.supabase.co
```

```bash
npx netlify-cli env:set SUPABASE_ANON_KEY sb_publishable_...
```

```bash
npx netlify-cli deploy --build --prod
```

> Don't use Netlify's drag-and-drop deploy: it uploads only static files, so the `/api` function
> (and therefore the whole backend) would be missing.

### Troubleshooting
| Symptom | Fix |
|---|---|
| `/api/health` says `"database":"in-memory"` | Env vars missing or not scoped to Functions. Add them and **redeploy**. |
| Site loads but has no data / 503 errors | Supabase project paused (free tier pauses after inactivity). Restore it in the Supabase dashboard. |
| Build fails on `tsc` | Run `npm run build --workspace=@coastwatch/web` locally and fix the reported type errors. |
| First request is slow | Netlify Function cold start (about 1–2 s). Open the site once before presenting. |
