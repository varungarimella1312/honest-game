# Current Project State
- Status: Commit 4 complete (game logging Server Actions, `LogModal` sheet, spoiler-protected `ReviewList`).
- Database Tables: `profiles`, `games`, `logs`, `lists`, `list_items` (defined in `src/db/schema.ts`).
- Active Routes:
  - `/` (Apple HIG search landing page with IGDB grid)
  - `/game/[slug]` (Game detail page with `GameStats`, `LogModal`, and `ReviewList`)
  - `/login` (Email + password sign in / sign up)
  - `/auth/callback` (Supabase auth code exchange + profile provisioning)
  - `/api/games/search` (GET proxy for IGDB `/v4/games`)
- Next Step: Build Commit 5 (`/u/[username]` profile & game lists).
