import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ChevronLeft,
  Gamepad2,
  MessageSquare,
  Plus,
} from "lucide-react";
import { GameStats } from "@/components/GameStats";
import { getGameStats, getOrCacheGameBySlug } from "@/lib/games";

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

  const stats = await getGameStats(game.id);
  const platforms = game.platforms ?? [];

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

          <div
            aria-label="Playthrough logging action"
            className="mt-4 w-full max-w-[240px] md:max-w-none"
          >
            <button
              type="button"
              disabled
              className="flex min-h-[44px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-4 py-2.5 text-[15px] font-semibold text-[var(--text-tertiary)]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Log Playthrough</span>
            </button>
            <p className="mt-1.5 text-center text-[12px] text-[var(--text-tertiary)]">
              Logging and rating coming next
            </p>
          </div>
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
                {stats.totalLogs} {stats.totalLogs === 1 ? "Entry" : "Entries"}
              </span>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-10 text-center">
              <MessageSquare
                className="mx-auto h-7 w-7 text-[var(--text-tertiary)]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
                No Community Reviews Yet
              </p>
              <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
                Spoiler-safe reviews and completion logs from players will
                appear here.
              </p>
            </div>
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
