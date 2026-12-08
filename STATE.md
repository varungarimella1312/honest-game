# Current Project State
- Status: Commit 3 complete (`getOrCacheGameBySlug`, `GameStats`, and `/game/[slug]` detail page).
- Database Tables: `profiles`, `games`, `logs`, `lists`, `list_items` (defined in `src/db/schema.ts`).
- Active Routes:
  - `/` (Apple HIG search landing page with IGDB grid)
  - `/game/[slug]` (Game detail page with lazy Postgres/IGDB caching and `GameStats`)
  - `/login` (Email + password sign in / sign up)
  - `/auth/callback` (Supabase auth code exchange + profile provisioning)
  - `/api/games/search` (GET proxy for IGDB `/v4/games`)
- Next Step: Push schema to Supabase Postgres and build Commit 4 (logging modal/actions and reviews).
