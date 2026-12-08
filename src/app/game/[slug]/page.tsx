import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { ChevronLeft, Gamepad2 } from "lucide-react";
import { GameStats } from "@/components/GameStats";
import {
  AddToListButton,
  type UserListSummary,
} from "@/components/AddToListButton";
import { LogModal, type ExistingUserLog } from "@/components/LogModal";
import { ReviewList, type ReviewEntry } from "@/components/ReviewList";
import { db } from "@/db";
import { listItems, lists, logs, profiles } from "@/db/schema";
import { getGameStats, getOrCacheGameBySlug } from "@/lib/games";
import { createClient, ensureUserProfile } from "@/lib/supabase/server";

const REVIEW_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function GameDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
      <div className="mb-6 h-5 w-20 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr] lg:gap-10">
        <div>
          <div className="aspect-[3/4] w-full max-w-[260px] rounded-2xl bg-[var(--bg-fill-tertiary)] ring-1 ring-inset ring-[var(--border-hairline)] motion-safe:animate-pulse" />
          <div className="mt-4 h-11 w-full max-w-[260px] rounded-xl bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
        </div>
        <div className="space-y-4">
          <div className="h-9 w-2/3 rounded-lg bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
          <div className="h-5 w-24 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
          <div className="flex gap-2">
            <div className="h-7 w-20 rounded-full bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
            <div className="h-7 w-24 rounded-full bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-4 w-full rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
            <div className="h-4 w-5/6 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
            <div className="h-4 w-4/6 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

async function GameDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const game = await getOrCacheGameBySlug(slug);

  if (!game) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [stats, rawReviews, existingLogRows, userLists, userListItems, currentProfile] =
    await Promise.all([
      getGameStats(game.id),
      db
        .select({
          id: logs.id,
          username: profiles.username,
          rating: logs.rating,
          status: logs.status,
          completionTier: logs.completionTier,
          hoursPlayed: logs.hoursPlayed,
          platform: logs.platform,
          reviewText: logs.reviewText,
          hasSpoiler: logs.hasSpoiler,
          loggedAt: logs.loggedAt,
        })
        .from(logs)
        .innerJoin(profiles, eq(logs.userId, profiles.id))
        .where(and(eq(logs.gameId, game.id), isNotNull(logs.reviewText)))
        .orderBy(desc(logs.loggedAt)),
      user
        ? db
            .select({
              id: logs.id,
              status: logs.status,
              rating: logs.rating,
              completionTier: logs.completionTier,
              hoursPlayed: logs.hoursPlayed,
              platform: logs.platform,
              reviewText: logs.reviewText,
              hasSpoiler: logs.hasSpoiler,
            })
            .from(logs)
            .where(and(eq(logs.userId, user.id), eq(logs.gameId, game.id)))
            .limit(1)
        : Promise.resolve([] as ExistingUserLog[]),
      user
        ? db
            .select({
              id: lists.id,
              title: lists.title,
              isRanked: lists.isRanked,
            })
            .from(lists)
            .where(eq(lists.userId, user.id))
            .orderBy(desc(lists.createdAt))
        : Promise.resolve([]),
      user
        ? db
            .select({ listId: listItems.listId })
            .from(listItems)
            .where(eq(listItems.gameId, game.id))
        : Promise.resolve([]),
      user ? ensureUserProfile(user) : Promise.resolve(null),
    ]);

  const listIdsContainingGame = new Set(
    userListItems.map((item) => item.listId)
  );
  const formattedUserLists: UserListSummary[] = userLists.map((list) => ({
    id: list.id,
    title: list.title,
    isRanked: list.isRanked,
    hasGame: listIdsContainingGame.has(list.id),
  }));

  const reviews: ReviewEntry[] = rawReviews
    .filter(
      (row): row is typeof row & { reviewText: string } =>
        Boolean(row.reviewText && row.reviewText.trim().length > 0)
    )
    .map((row) => ({
      id: row.id,
      username: row.username,
      rating: row.rating,
      status: row.status,
      completionTier: row.completionTier,
      hoursPlayed: row.hoursPlayed,
      platform: row.platform,
      reviewText: row.reviewText,
      hasSpoiler: row.hasSpoiler,
      formattedDate: REVIEW_DATE_FORMATTER.format(row.loggedAt),
    }));

  const platforms = game.platforms ?? [];
  const existingLog = existingLogRows[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg pr-2 text-[14px] font-medium text-[var(--accent)] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Search</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr] lg:gap-10">
        <aside className="flex flex-col items-start">
          <div className="relative aspect-[3/4] w-full max-w-[240px] overflow-hidden rounded-2xl bg-[var(--bg-grouped)] ring-1 ring-inset ring-[var(--border-hairline)] md:max-w-none">
            {game.coverUrl ? (
              <Image
                src={game.coverUrl}
                alt={game.name}
                fill
                priority
                sizes="(max-width: 768px) 240px, 260px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-[var(--text-tertiary)]">
                <Gamepad2
                  className="h-9 w-9"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span className="text-[13px] font-medium">No Cover Art</span>
              </div>
            )}
          </div>

          <LogModal
            gameId={game.id}
            gameSlug={game.slug}
            gameName={game.name}
            platforms={platforms}
            isAuthenticated={Boolean(user)}
            existingLog={existingLog}
          />

          {user && currentProfile && (
            <AddToListButton
              gameId={game.id}
              gameName={game.name}
              username={currentProfile.username}
              lists={formattedUserLists}
            />
          )}
        </aside>

        <div className="min-w-0 space-y-8">
          <header>
            <h1 className="text-[28px] leading-[1.12] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[36px]">
              {game.name}
            </h1>

            <p className="mt-2 text-[15px] font-medium text-[var(--text-secondary)] tabular-nums">
              {game.releaseYear ? game.releaseYear : "Release Year TBA"}
            </p>

            {platforms.length > 0 && (
              <ul
                aria-label="Platforms"
                className="mt-4 flex flex-wrap gap-2"
              >
                {platforms.map((platform) => (
                  <li
                    key={platform}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)]"
                  >
                    {platform}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5">
              <h2 className="mb-1.5 text-[13px] font-semibold tracking-tight text-[var(--text-secondary)]">
                Overview
              </h2>
              <p className="max-w-prose text-[15px] leading-[1.6] text-[var(--text-secondary)] sm:text-[16px]">
                {game.summary ?? "No summary available for this title."}
              </p>
            </div>
          </header>

          <GameStats stats={stats} />

          <section
            aria-labelledby="community-reviews-heading"
            className="border-t border-[var(--border-hairline)] pt-8"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="community-reviews-heading"
                className="text-[20px] leading-tight font-semibold tracking-[-0.015em] text-[var(--text-primary)]"
              >
                Community Reviews
              </h2>
              <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums">
                {reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}
              </span>
            </div>

            <ReviewList reviews={reviews} />
          </section>
        </div>
      </div>
    </main>
  );
}

export default function GamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<GameDetailSkeleton />}>
      <GameDetailContent params={params} />
    </Suspense>
  );
}
