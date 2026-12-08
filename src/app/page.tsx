"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  Gamepad2,
  Loader2,
  Search,
  X,
} from "lucide-react";
import type { IgdbGameResult } from "@/lib/igdb";

const SUGGESTED_SEARCHES = [
  { title: "Elden Ring", subtitle: "Action RPG · 2022" },
  { title: "Hollow Knight", subtitle: "Metroidvania · 2017" },
  { title: "Baldur's Gate 3", subtitle: "CRPG · 2023" },
  { title: "Hades", subtitle: "Roguelike · 2020" },
  { title: "Chrono Trigger", subtitle: "JRPG · 1995" },
  { title: "Disco Elysium", subtitle: "Narrative RPG · 2019" },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<IgdbGameResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleQueryChange(nextValue: string) {
    setQuery(nextValue);
    if (!nextValue.trim()) {
      setGames([]);
      setError(null);
      setIsLoading(false);
      setHasSearched(false);
    }
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        return;
      }

      if (
        event.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/games/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Search request failed");
        }

        const data = (await response.json()) as {
          games?: IgdbGameResult[];
          error?: string;
        };

        setGames(data.games ?? []);
        setHasSearched(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setError(
          "Unable to load search results. Check your connection and try again."
        );
        setGames([]);
        setHasSearched(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-glass)] backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none">
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg py-1 text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            <Gamepad2
              className="h-[18px] w-[18px] text-[var(--text-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Honest Game</span>
          </Link>

          <div className="flex items-center gap-3 text-[13px] text-[var(--text-tertiary)] tabular-nums">
            {games.length > 0 ? (
              <span>
                {games.length} {games.length === 1 ? "Result" : "Results"}
              </span>
            ) : (
              <span>IGDB Catalog</span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <section className="max-w-2xl">
          <h1 className="text-[32px] leading-[1.12] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[40px]">
            Search
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
            Find any game in the IGDB catalog to inspect details and log your
            playthrough.
          </p>

          <div className="mt-6">
            <div className="relative flex items-center rounded-xl bg-[var(--bg-fill-tertiary)] ring-1 ring-inset ring-[var(--border-hairline)] transition-colors focus-within:bg-[var(--bg-canvas)] focus-within:ring-2 focus-within:ring-[var(--accent)]">
              <Search
                className="pointer-events-none ml-3.5 h-[17px] w-[17px] shrink-0 text-[var(--text-tertiary)]"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    if (query) {
                      handleQueryChange("");
                    } else {
                      inputRef.current?.blur();
                    }
                  }
                }}
                placeholder="Search games, series, or titles"
                aria-label="Search games"
                className="h-11 w-full bg-transparent px-3 text-[17px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none sm:text-[15px]"
              />
              <div className="mr-2 flex shrink-0 items-center">
                {isLoading ? (
                  <div className="flex h-8 w-8 items-center justify-center">
                    <Loader2
                      className="h-4 w-4 text-[var(--text-tertiary)] motion-safe:animate-spin"
                      aria-label="Searching"
                    />
                  </div>
                ) : query ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleQueryChange("");
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-fill-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <X className="h-4 w-4" strokeWidth={2} />
                  </button>
                ) : (
                  <kbd className="hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-tertiary)] sm:inline-block">
                    /
                  </kbd>
                )}
              </div>
            </div>
          </div>
        </section>

        {!query.trim() && (
          <section className="mt-10 max-w-2xl" aria-label="Suggested Searches">
            <h2 className="mb-3 px-1 text-[13px] font-semibold tracking-tight text-[var(--text-secondary)]">
              Suggested Searches
            </h2>
            <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] divide-y divide-[var(--border-hairline)]">
              {SUGGESTED_SEARCHES.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => handleQueryChange(item.title)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[var(--bg-fill-tertiary)] focus-visible:bg-[var(--bg-fill-tertiary)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Search
                      className="h-4 w-4 shrink-0 text-[var(--text-tertiary)]"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span className="truncate text-[15px] font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums">
                      {item.subtitle}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-[var(--text-tertiary)]"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10" aria-live="polite">
          {error && (
            <div
              role="alert"
              className="max-w-2xl rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-[14px] font-medium text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          {isLoading && games.length === 0 && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index}>
                  <div className="aspect-[3/4] rounded-xl bg-[var(--bg-fill-tertiary)] ring-1 ring-inset ring-[var(--border-hairline)] motion-safe:animate-pulse" />
                  <div className="mt-2.5 space-y-2">
                    <div className="h-4 w-4/5 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
                    <div className="h-3.5 w-2/5 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && hasSearched && !error && games.length === 0 && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-14 text-center">
              <Search
                className="mx-auto h-8 w-8 text-[var(--text-tertiary)]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <p className="mt-3 text-[17px] font-semibold text-[var(--text-primary)]">
                No Results for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
                Check the spelling or try a different title.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleQueryChange("");
                  inputRef.current?.focus();
                }}
                className="mt-5 inline-flex min-h-[36px] items-center justify-center rounded-full bg-[var(--accent)] px-4 py-1.5 text-[14px] font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                Clear Search
              </button>
            </div>
          )}

          {games.length > 0 && (
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5 text-[13px] text-[var(--text-secondary)]">
                <span className="font-medium tabular-nums">
                  {games.length} {games.length === 1 ? "Game" : "Games"}
                </span>
                {isLoading && (
                  <span className="text-[var(--text-tertiary)]">
                    Updating…
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5">
                {games.map((game) => (
                  <Link
                    key={game.igdbId}
                    href={`/game/${game.slug}`}
                    className="group flex flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[var(--bg-grouped)] ring-1 ring-inset ring-[var(--border-hairline)]">
                      {game.coverUrl ? (
                        <Image
                          src={game.coverUrl}
                          alt={game.name}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                          className="object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center text-[var(--text-tertiary)]">
                          <Gamepad2
                            className="h-7 w-7"
                            strokeWidth={1.6}
                            aria-hidden="true"
                          />
                          <span className="text-[12px] font-medium">
                            No Cover
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5">
                      <h2 className="line-clamp-2 text-[15px] leading-[1.3] font-semibold tracking-[-0.01em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                        {game.name}
                      </h2>
                      <p className="mt-1 truncate text-[13px] text-[var(--text-tertiary)] tabular-nums">
                        {game.releaseYear ?? "TBA"}
                        {game.platforms.length > 0
                          ? ` · ${game.platforms[0]}`
                          : ""}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
