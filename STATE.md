# Current Project State
- Status: Commit 2 complete (Supabase SSR auth, middleware session refresh, auto-profile creation, `/login`, global `Navbar`).
- Database Tables: `profiles`, `games`, `logs`, `lists`, `list_items` (defined in `src/db/schema.ts`).
- Active Routes:
  - `/` (Apple HIG search landing page with IGDB grid)
  - `/login` (Email + password sign in / sign up)
  - `/auth/callback` (Supabase auth code exchange + profile provisioning)
  - `/api/games/search` (GET proxy for IGDB `/v4/games`)
- Next Step: Push schema to Supabase Postgres and build Commit 3 (`/game/[slug]` page and game logging).
