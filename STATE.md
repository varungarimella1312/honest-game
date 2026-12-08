# Current Project State
- Status: Commit 1 complete (Drizzle schema, IGDB search proxy, dark landing search UI).
- Database Tables: `profiles`, `games`, `logs`, `lists`, `list_items` (defined in `src/db/schema.ts`).
- Active Routes:
  - `/` (Landing page with live IGDB search grid linking to `/game/[slug]`)
  - `/api/games/search` (GET proxy for IGDB `/v4/games` with Twitch OAuth token caching)
- Next Step: Push schema to Supabase Postgres and build Commit 2 (`/game/[slug]` page and logging).
