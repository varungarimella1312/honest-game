# Honest Game

Context-aware game logging, reviews, and ranked lists — Letterboxd for games, built with playtime, platform, and completion-tier context.

## Core Features

- **Live IGDB Search & Lazy Postgres Caching**: Debounced search over the IGDB `/v4/games` catalog (`GET /api/games/search`) with Twitch OAuth token caching. Visiting `/game/[slug]` checks PostgreSQL first and caches the game record lazily on first visit.
- **Context-Aware Game Logging**: Log games with a `0.5`–`5.0` star rating, play status (`PLAYED`, `PLAYING`, `BACKLOG`, `DROPPED`), completion tier (`MAIN_STORY`, `COMPLETIONIST`, `DROPPED`, `ENDLESS`), hours played, and platform.
- **Aggregate Metrics & Spoiler-Protected Reviews**: Game pages compute average star ratings and average hours broken down by completion tier. Reviews marked with spoilers are blurred behind a reveal toggle, and readers can filter reviews by `All Reviews`, `Main Story / 100%`, or `10+ Hours Played`.
- **User Profiles & Gaming Diary**: Public `/u/[username]` profiles summarize total games logged, total hours played, and completed count, followed by a chronological gaming diary and custom lists.
- **Ranked & Unranked Custom Lists**: Authenticated users can create ranked or unranked lists, add games with optional per-game notes, and view ordered collections at `/lists/[id]`.
- **Global Activity Feed**: The home page displays the 20 most recent public logs across all users when no search query is active.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Actions, Cache Components, Partial Prerendering), React 19, TypeScript
- **Styling**: Tailwind CSS v4, Lucide Icons, Apple HIG-inspired adaptive light/dark tokens
- **Database & ORM**: PostgreSQL (Supabase) with Drizzle ORM (`postgres` driver configured for Supabase pooler compatibility)
- **Authentication**: Supabase Auth (`@supabase/ssr`) with automatic `profiles` provisioning on login
- **Game Metadata**: IGDB API v4 via Twitch Client Credentials OAuth

## Database Schema

Defined in `src/db/schema.ts`:

- `profiles`: `id` (uuid), `username` (unique), `avatar_url`, `bio`, `created_at`
- `games`: `id`, `igdb_id` (unique), `slug` (unique), `name`, `cover_url`, `release_year`, `summary`, `platforms` (jsonb `string[]`), `updated_at`
- `logs`: `id`, `user_id`, `game_id`, `status`, `rating`, `completion_tier`, `hours_played`, `platform`, `review_text`, `has_spoiler`, `logged_at`
- `lists`: `id`, `user_id`, `title`, `description`, `is_ranked`, `created_at`
- `list_items`: `id`, `list_id`, `game_id`, `position`, `note`

## Project Structure

```text
src/
├── app/
│   ├── actions/
│   │   ├── lists.ts          # Server Actions for creating lists and managing items
│   │   └── logs.ts           # Server Actions for upserting and deleting game logs
│   ├── api/
│   │   └── games/search/     # GET proxy for IGDB /v4/games search
│   ├── auth/callback/        # Supabase Auth PKCE callback & profile provisioning
│   ├── game/[slug]/          # Game detail, aggregate metrics, log modal, and reviews
│   ├── lists/[id]/           # Custom and ranked game list detail page
│   ├── login/                # Email + password sign-in and sign-up page
│   ├── u/[username]/         # User profile, stats, lists, and chronological diary
│   ├── globals.css           # Semantic light/dark/high-contrast design tokens
│   ├── layout.tsx            # Root layout with global Navbar
│   └── page.tsx              # Live search landing page and global activity feed
├── components/
│   ├── ActivityCard.tsx      # Feed card and HomeSearchShell
│   ├── AddToListButton.tsx   # Modal to add/remove a game across user lists
│   ├── CreateListModal.tsx   # Modal to create ranked or unranked lists
│   ├── GameStats.tsx         # Community rating and completion-tier hours card
│   ├── LogModal.tsx          # Sheet modal for logging status, rating, hours, and review
│   ├── Navbar.tsx            # Translucent top bar with auth state and sign-out
│   └── ReviewList.tsx        # Segmented review filters and spoiler-blurred review cards
├── db/
│   ├── index.ts              # Drizzle client with Supabase pooler settings
│   └── schema.ts             # PostgreSQL table definitions
├── lib/
│   ├── supabase/
│   │   ├── client.ts         # Browser Supabase client
│   │   └── server.ts         # Server Supabase client and ensureUserProfile helper
│   ├── games.ts              # Lazy IGDB-to-Postgres game caching and stats queries
│   └── igdb.ts               # Twitch OAuth token cache and IGDB search client
└── middleware.ts             # Supabase session refresh middleware
```

## Local Development Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Create `.env.local` in the project root with your Supabase, PostgreSQL, and Twitch/IGDB credentials:

   ```env
   DATABASE_URL=postgresql://...
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   TWITCH_CLIENT_ID=your-twitch-client-id
   TWITCH_CLIENT_SECRET=your-twitch-client-secret
   ```

3. **Push the database schema**

   ```bash
   npx drizzle-kit push
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.
