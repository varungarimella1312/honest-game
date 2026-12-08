import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { count, desc, eq, inArray } from "drizzle-orm";
import {
  BookOpen,
  ChevronRight,
  Gamepad2,
  ListOrdered,
  Star,
} from "lucide-react";
import { CreateListModal } from "@/components/CreateListModal";
import { db } from "@/db";
import {
  games,
  listItems,
  lists,
  logs,
  profiles,
  type CompletionTier,
  type LogStatus,
} from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

const DIARY_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const STATUS_LABELS: Record<LogStatus, string> = {
  PLAYED: "Played",
  PLAYING: "Playing",
  BACKLOG: "Backlog",
  DROPPED: "Dropped",
};

const TIER_LABELS: Record<CompletionTier, string> = {
  MAIN_STORY: "Main Story",
  COMPLETIONIST: "100% Completion",
  DROPPED: "Dropped",
  ENDLESS: "Endless",
};

function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} hrs`;
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-lg bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
          <div className="h-4 w-32 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="mt-6 h-20 w-full rounded-2xl bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
      <div className="mt-10 h-48 w-full rounded-2xl bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
    </div>
  );
}

async function ProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  await connection();
  const { username } = await params;
  const normalizedUsername = decodeURIComponent(username).trim().toLowerCase();

  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalizedUsername))
    .limit(1);

  const profile = profileRows[0];
  if (!profile) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOwnProfile = user?.id === profile.id;

  const [diaryEntries, userLists] = await Promise.all([
    db
      .select({
        id: logs.id,
        status: logs.status,
        rating: logs.rating,
        completionTier: logs.completionTier,
        hoursPlayed: logs.hoursPlayed,
        platform: logs.platform,
        loggedAt: logs.loggedAt,
        gameId: games.id,
        gameSlug: games.slug,
        gameName: games.name,
        gameCoverUrl: games.coverUrl,
        gameReleaseYear: games.releaseYear,
      })
      .from(logs)
      .innerJoin(games, eq(logs.gameId, games.id))
      .where(eq(logs.userId, profile.id))
      .orderBy(desc(logs.loggedAt)),
    db
      .select()
      .from(lists)
      .where(eq(lists.userId, profile.id))
      .orderBy(desc(lists.createdAt)),
  ]);

  const listIds = userLists.map((list) => list.id);
  const itemCounts =
    listIds.length > 0
      ? await db
          .select({
            listId: listItems.listId,
            itemCount: count(),
          })
          .from(listItems)
          .where(inArray(listItems.listId, listIds))
          .groupBy(listItems.listId)
      : [];

  const listCountMap = new Map(
    itemCounts.map((row) => [row.listId, Number(row.itemCount)])
  );

  const totalGamesLogged = diaryEntries.length;
  const totalHoursPlayed = diaryEntries.reduce(
    (sum, entry) => sum + (entry.hoursPlayed ?? 0),
    0
  );
  const completedCount = diaryEntries.filter(
    (entry) => entry.status === "PLAYED"
  ).length;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <header className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-grouped)] text-[22px] font-bold text-[var(--text-primary)] uppercase">
              {profile.username.slice(0, 1)}
            </div>
            <div>
              <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[34px]">
                {profile.username}
              </h1>
              <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
                {profile.bio ?? "Game Diary & Curated Lists"}
              </p>
            </div>
          </div>

          {isOwnProfile && <CreateListModal />}
        </div>

        <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)]">
          <div className="px-4 py-4 sm:px-6">
            <div className="text-[12px] font-medium text-[var(--text-secondary)] sm:text-[13px]">
              Games Logged
            </div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums sm:text-[26px]">
              {totalGamesLogged}
            </div>
          </div>

          <div className="px-4 py-4 sm:px-6">
            <div className="text-[12px] font-medium text-[var(--text-secondary)] sm:text-[13px]">
              Hours Played
            </div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums sm:text-[26px]">
              {Math.round(totalHoursPlayed * 10) / 10}
            </div>
          </div>

          <div className="px-4 py-4 sm:px-6">
            <div className="text-[12px] font-medium text-[var(--text-secondary)] sm:text-[13px]">
              Completed
            </div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums sm:text-[26px]">
              {completedCount}
            </div>
          </div>
        </div>
      </header>

      <section aria-labelledby="custom-lists-heading" className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="custom-lists-heading"
            className="text-[20px] leading-tight font-semibold tracking-[-0.015em] text-[var(--text-primary)]"
          >
            Lists
          </h2>
          <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums">
            {userLists.length} {userLists.length === 1 ? "List" : "Lists"}
          </span>
        </div>

        {userLists.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-10 text-center">
            <ListOrdered
              className="mx-auto h-7 w-7 text-[var(--text-tertiary)]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
              No Lists Yet
            </p>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              {isOwnProfile
                ? "Create a list to organize favorites or ranked collections."
                : "This player has not created any public lists yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {userLists.map((list) => {
              const itemCount = listCountMap.get(list.id) ?? 0;
              return (
                <Link
                  key={list.id}
                  href={`/lists/${list.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] p-5 transition-colors hover:bg-[var(--bg-fill-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                        {list.title}
                      </h3>
                      <ChevronRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-tertiary)]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </div>
                    {list.description && (
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {list.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-[12px] text-[var(--text-tertiary)] tabular-nums">
                    <span>
                      {itemCount} {itemCount === 1 ? "game" : "games"}
                    </span>
                    {list.isRanked && (
                      <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        Ranked
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section
        aria-labelledby="gaming-diary-heading"
        className="mt-10 border-t border-[var(--border-hairline)] pt-8"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="gaming-diary-heading"
            className="text-[20px] leading-tight font-semibold tracking-[-0.015em] text-[var(--text-primary)]"
          >
            Gaming Diary
          </h2>
          <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums">
            {diaryEntries.length}{" "}
            {diaryEntries.length === 1 ? "Entry" : "Entries"}
          </span>
        </div>

        {diaryEntries.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-10 text-center">
            <BookOpen
              className="mx-auto h-7 w-7 text-[var(--text-tertiary)]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
              No Logged Games Yet
            </p>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              {isOwnProfile
                ? "Search for any game to log your first playthrough."
                : "Playthrough logs will appear here once added."}
            </p>
            {isOwnProfile && (
              <Link
                href="/"
                className="mt-4 inline-flex min-h-[36px] items-center justify-center rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
              >
                Browse Games
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] divide-y divide-[var(--border-hairline)]">
            {diaryEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <Link
                    href={`/game/${entry.gameSlug}`}
                    className="relative aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-canvas)] ring-1 ring-inset ring-[var(--border-hairline)]"
                  >
                    {entry.gameCoverUrl ? (
                      <Image
                        src={entry.gameCoverUrl}
                        alt={entry.gameName}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                        <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0">
                    <Link
                      href={`/game/${entry.gameSlug}`}
                      className="block truncate text-[15px] font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {entry.gameName}
                    </Link>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                      <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-medium">
                        {STATUS_LABELS[entry.status]}
                      </span>
                      {entry.completionTier && (
                        <span>{TIER_LABELS[entry.completionTier]}</span>
                      )}
                      {entry.hoursPlayed !== null && (
                        <span>· {formatHours(entry.hoursPlayed)}</span>
                      )}
                      {entry.platform && <span>· {entry.platform}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pl-[62px] sm:justify-end sm:pl-0">
                  {entry.rating !== null ? (
                    <div className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--text-primary)] tabular-nums">
                      <Star
                        className="h-3.5 w-3.5 fill-[var(--text-primary)] text-[var(--text-primary)]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>{entry.rating.toFixed(1)}</span>
                    </div>
                  ) : (
                    <span className="text-[12px] text-[var(--text-tertiary)]">
                      Unrated
                    </span>
                  )}

                  <span className="text-[12px] text-[var(--text-tertiary)] tabular-nums">
                    {DIARY_DATE_FORMATTER.format(entry.loggedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent params={params} />
    </Suspense>
  );
}
