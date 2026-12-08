# Current Project State
- Status: Commit 1 + Apple HIG home search redesign complete (`globals.css`, `layout.tsx`, `page.tsx`).
- Database Tables: `profiles`, `games`, `logs`, `lists`, `list_items` (defined in `src/db/schema.ts`).
- Active Routes:
  - `/` (Apple HIG adaptive light/dark search landing page with Liquid Glass sticky header and IGDB grid)
  - `/api/games/search` (GET proxy for IGDB `/v4/games` with Twitch OAuth token caching)
- Next Step: Push schema to Supabase Postgres and build Commit 2 (`/game/[slug]` page and logging).
