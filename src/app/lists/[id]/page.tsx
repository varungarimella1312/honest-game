import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { ChevronLeft, Gamepad2, ListOrdered, Trash2 } from "lucide-react";
import { removeGameFromList } from "@/app/actions/lists";
import { db } from "@/db";
import { games, listItems, lists, profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

function ListDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <div className="mb-6 h-5 w-24 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
      <div className="h-9 w-2/3 rounded-lg bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
      <div className="mt-3 h-5 w-40 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
      <div className="mt-8 h-64 w-full rounded-2xl bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
    </div>
  );
}

async function ListDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const listId = Number(id);

  if (!Number.isInteger(listId) || listId <= 0) {
    notFound();
  }

  const listRows = await db
    .select({
      id: lists.id,
      userId: lists.userId,
      title: lists.title,
      description: lists.description,
      isRanked: lists.isRanked,
      creatorUsername: profiles.username,
    })
    .from(lists)
    .innerJoin(profiles, eq(lists.userId, profiles.id))
    .where(eq(lists.id, listId))
    .limit(1);

  const list = listRows[0];
  if (!list) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOwner = user?.id === list.userId;

  const items = await db
    .select({
      id: listItems.id,
      position: listItems.position,
      note: listItems.note,
      gameId: games.id,
      gameSlug: games.slug,
      gameName: games.name,
      gameCoverUrl: games.coverUrl,
      gameReleaseYear: games.releaseYear,
    })
    .from(listItems)
    .innerJoin(games, eq(listItems.gameId, games.id))
    .where(eq(listItems.listId, list.id))
    .orderBy(asc(listItems.position));

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
      <div className="mb-6">
        <Link
          href={`/u/${list.creatorUsername}`}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg pr-2 text-[14px] font-medium text-[var(--accent)] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>{list.creatorUsername}</span>
        </Link>
      </div>

      <header className="border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          {list.isRanked && (
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-secondary)]">
              Ranked List
            </span>
          )}
          <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums">
            {items.length} {items.length === 1 ? "Game" : "Games"}
          </span>
        </div>

        <h1 className="mt-2.5 text-[28px] leading-[1.12] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[36px]">
          {list.title}
        </h1>

        <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
          Curated by{" "}
          <Link
            href={`/u/${list.creatorUsername}`}
            className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
          >
            {list.creatorUsername}
          </Link>
        </p>

        {list.description && (
          <p className="mt-4 max-w-prose text-[15px] leading-[1.6] text-[var(--text-secondary)]">
            {list.description}
          </p>
        )}
      </header>

      <section className="mt-8" aria-label="List Games">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-12 text-center">
            <ListOrdered
              className="mx-auto h-7 w-7 text-[var(--text-tertiary)]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
              This List Is Empty
            </p>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              {isOwner
                ? "Open any game page and use Add to List to start curating."
                : "No games have been added to this list yet."}
            </p>
            {isOwner && (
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
            {items.map((item, index) => {
              async function removeAction() {
                "use server";
                await removeGameFromList(listId, item.gameId);
              }

              return (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 px-4 py-4 sm:px-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
                    {list.isRanked && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[13px] font-bold text-[var(--text-primary)] tabular-nums">
                        {index + 1}
                      </div>
                    )}

                    <Link
                      href={`/game/${item.gameSlug}`}
                      className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-canvas)] ring-1 ring-inset ring-[var(--border-hairline)] sm:w-16"
                    >
                      {item.gameCoverUrl ? (
                        <Image
                          src={item.gameCoverUrl}
                          alt={item.gameName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                          <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0">
                      <Link
                        href={`/game/${item.gameSlug}`}
                        className="text-[16px] font-semibold leading-snug text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                      >
                        {item.gameName}
                      </Link>
                      <div className="mt-0.5 text-[13px] text-[var(--text-tertiary)] tabular-nums">
                        {item.gameReleaseYear ?? "Release Year TBA"}
                      </div>
                      {item.note && (
                        <p className="mt-2 max-w-prose text-[14px] leading-relaxed text-[var(--text-secondary)]">
                          {item.note}
                        </p>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <form action={removeAction} className="shrink-0">
                      <button
                        type="submit"
                        aria-label={`Remove ${item.gameName} from list`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium text-[var(--text-tertiary)] transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default function ListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ListDetailSkeleton />}>
      <ListDetailContent params={params} />
    </Suspense>
  );
}
