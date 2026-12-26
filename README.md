# My Feed

My Feed is a mobile-friendly photo-sharing progressive web app. It uses Supabase
Auth, Postgres, Row Level Security, and Storage for real accounts and shared data.

## Connect a Supabase project

1. Create a Supabase project.
2. Open the Supabase SQL Editor and run [`supabase/schema.sql`](supabase/schema.sql).
3. Open Project Settings → API and copy the Project URL and publishable (or legacy
   anon) key.
4. Open My Feed, enter those two values, and create an account.

Only the public publishable/anon key belongs in the browser. Never enter a
service-role or secret key. The schema enables RLS and limits writes to the
authenticated account. Uploaded photos are public URLs so they can be rendered
inside posts; the bucket limits uploads to supported image types and 8 MB.

The project URL and public key are stored in that browser's local storage. Account
data, posts, likes, comments, follows, and photos are stored in the connected
Supabase project.

## Run locally

```sh
npm ci
npm run dev
```

Or set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` before starting Vite.

## Install on mobile

Open the deployed site in Chrome and use the browser menu → **Install app** or
**Add to Home screen**.
