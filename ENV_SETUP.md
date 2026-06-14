# Environment Setup Guide

This project needs two env files:

- `frontend/.env`
- `backend/.env`

Important:

- The app does **not** read `.env.example` files at runtime
- It reads `frontend/.env` and `backend/.env`
- Right now, in this workspace, both real `.env` files are still missing

Use the existing example files as the starting point:

```bash
copy frontend\.env.example frontend\.env
copy backend\.env.example backend\.env
```

If `copy` does not work in your shell, just create the files manually.

## Current status

What I verified locally:

- [frontend/src/lib/supabase.ts](/c:/lost%20and%20found/frontend/src/lib/supabase.ts) is correctly reading `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- [supabase/migrations/0001_initial_schema.sql](/c:/lost%20and%20found/supabase/migrations/0001_initial_schema.sql) exists and is ready to run in Supabase SQL Editor
- `npm run build` succeeds for the monorepo

What is still not verified as running:

- `frontend/.env` does not exist yet
- `backend/.env` exists, but `GEMINI_API_KEY` is optional and only needed if you want Gemini-powered replies instead of the database-only fallback
- I cannot verify live frontend login, live backend startup, or realtime database features until the missing or placeholder values are filled
- I also cannot verify the database schema is applied until you run the SQL in your Supabase project

## 1. Frontend env

Create `frontend/.env` with:

```env
VITE_API_BASE_URL=/api/v1
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

### Where to get these values

`VITE_API_BASE_URL`

- For local development, keep this as `/api/v1`

`VITE_SUPABASE_URL`

- Open your Supabase project dashboard
- Go to `Project Settings`
- Go to `Data API` or `API`
- Copy `Project URL`
- It looks like `https://xxxxx.supabase.co`

`VITE_SUPABASE_ANON_KEY`

- In the same Supabase `API` page
- Copy the `anon` `public` key

Your frontend `.env.example` is still placeholder-based, which is fine.
What matters is creating the real `frontend/.env`.

## 2. Backend env

Create `backend/.env` with:

```env
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://postgres:[YOUR_DB_PASSWORD]@db.YOUR-PROJECT-REF.supabase.co:5432/postgres
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY=
CHATBOT_MODEL=gemini-3.5-flash
```

### Where to get these values

`PORT`

- Keep `3000` for local backend

`FRONTEND_ORIGIN`

- Keep `http://localhost:5173` for local Vite frontend

`DATABASE_URL`

- Open Supabase
- Go to `Project Settings`
- Go to `Database`
- Find the connection string section
- Choose the `URI` or `Node.js` connection string
- Replace `[YOUR_DB_PASSWORD]` with the actual database password you set for the project

It usually looks similar to:

```env
postgresql://postgres:your-password@db.your-project-ref.supabase.co:5432/postgres
```

`SUPABASE_URL`

- Same value as frontend `VITE_SUPABASE_URL`

`SUPABASE_ANON_KEY`

- Same value as frontend `VITE_SUPABASE_ANON_KEY`

`SUPABASE_SERVICE_ROLE_KEY`

- In Supabase `Project Settings` -> `API`
- Copy the `service_role` key
- Keep this only in `backend/.env`
- Never place this in the frontend
- If you previously pasted a real service-role key into `backend/.env.example`, rotate that key in Supabase if it was committed or shared

`GEMINI_API_KEY`

- This is optional
- Open Google AI Studio
- Create a Gemini API key for free
- Paste that key here
- If you leave it blank, the backend will still start and the chatbot will use the database-only fallback

`CHATBOT_MODEL`

- For Gemini, use `gemini-3.5-flash`
- For Hugging Face, keep a model that your account can access
- This only matters if you add a Gemini key

## 3. Apply the database schema

After your Supabase project exists, run the SQL in:

`supabase/migrations/0001_initial_schema.sql`
`supabase/migrations/0002_require_item_images.sql`

You can do that in:

- Supabase dashboard
- `SQL Editor`
- New query
- paste the file contents
- run it

This step is still required. I cannot execute the Supabase web SQL editor from here.

The second migration backfills any older `items.image_url` values and makes the image column mandatory for new item creation.

For the live counter to update in the browser, also make sure Supabase Realtime is enabled for `public.found_item_stats`.
In Supabase this is usually done from:

- `Database`
- `Replication` or `Publications`
- enable the table for realtime / `postgres_changes`

## 4. Start the apps

From the repo root:

```bash
npm install
npm run dev
```

Or separately:

```bash
npm run dev --workspace=backend
npm run dev --workspace=frontend
```

Because the real `.env` files are still missing right now, these commands will not boot successfully until you create them.

## 5. Why you saw those errors

Frontend black screen:

- `frontend/src/lib/supabase.ts` expected `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- without `frontend/.env`, Vite had nothing to inject

Backend crash:

- `backend/src/infrastructure/config/env.ts` requires `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`
- without `backend/.env`, the backend correctly stops on startup

## 6. Quick minimum working setup

If you want the shortest path to boot locally, you need:

Frontend:

```env
VITE_API_BASE_URL=/api/v1
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Backend:

```env
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://postgres:[YOUR_DB_PASSWORD]@db.YOUR-PROJECT-REF.supabase.co:5432/postgres
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY=
CHATBOT_MODEL=gemini-3.5-flash
```

## 7. What remains for you

Only these manual steps are left:

1. Create `frontend/.env` from `frontend/.env.example`
2. Create `backend/.env` from `backend/.env.example`
3. Replace placeholder values with your real Supabase values
4. Make sure `DATABASE_URL` contains your actual database password
5. Run [supabase/migrations/0001_initial_schema.sql](/c:/lost%20and%20found/supabase/migrations/0001_initial_schema.sql) in the Supabase SQL Editor
6. Enable realtime for `public.found_item_stats` in Supabase if it is not already enabled
7. Restart the dev servers

## 8. Verification status

Running fine locally right now:

- Build pipeline: yes
- Source code wiring for Supabase env names: yes
- Gemini chatbot wiring: yes
- Database-only fallback when Gemini key is missing: yes

Not yet runnable in live dev mode from this workspace:

- Frontend dev session: not fully verified against your live Supabase project from here
- Backend dev server: verified listening on port 3000 in this workspace
- Database-backed features: not verified, because the Supabase SQL migration must be run in your project

## 9. Important restart note

Whenever you create or change a `.env` file:

- stop the running dev server
- start it again

Vite and the backend process will not reliably pick up new env values until restart.
