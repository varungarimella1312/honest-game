"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Gamepad2, Loader2, Search, X } from "lucide-react";
import type { IgdbGameResult } from "@/lib/igdb";

const SUGGESTED_QUERIES = [
  "Elden Ring",
  "Hollow Knight",
  "Baldur's Gate 3",
  "Hades",
  "Chrono Trigger",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<IgdbGameResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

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
        setError("Unable to load games right now. Please try again.");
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-emerald-500/30 selection:text-emerald-200">
      <header className="border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-zinc-100 transition-colors hover:text-emerald-400"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Gamepad2 className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight">
              Honest Game
            </span>
          </Link>
          <span className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            Game Diary &amp; Lists
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <section className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-50 sm:text-5xl">
            Track games you&apos;ve played.
            <span className="block text-emerald-400">Rate without the hype.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">
            Search the IGDB catalog to log completions, write spoiler-safe
            reviews, and curate ranked lists.
          </p>

          <div className="relative mt-8">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Search for any video game..."
              aria-label="Search games"
              className="h-13 w-full rounded-xl border border-zinc-800 bg-zinc-900/90 pr-12 pl-12 text-base text-zinc-100 placeholder-zinc-500 shadow-lg shadow-black/30 transition-colors outline-none focus:border-emerald-500/70 focus:bg-zinc-900"
            />
            {isLoading ? (
              <Loader2 className="absolute top-1/2 right-4 h-5 w-5 -translate-y-1/2 animate-spin text-emerald-400" />
            ) : query ? (
              <button
                type="button"
                onClick={() => handleQueryChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {!query.trim() && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-zinc-500">Try:</span>
              {SUGGESTED_QUERIES.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleQueryChange(suggestion)}
                  className="rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="mt-12">
          {error && (
            <div className="mx-auto max-w-xl rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-center text-sm text-red-300">
              {error}
            </div>
          )}

          {isLoading && games.length === 0 && (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-zinc-900 bg-zinc-900/50"
                >
                  <div className="aspect-[3/4] animate-pulse bg-zinc-800/70" />
                  <div className="space-y-2 p-3">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-800/70" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-zinc-800/50" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && hasSearched && !error && games.length === 0 && (
            <div className="rounded-2xl border border-zinc-900 bg-zinc-900/40 px-6 py-14 text-center">
              <Gamepad2 className="mx-auto h-10 w-10 text-zinc-600" />
              <p className="mt-3 text-base font-medium text-zinc-300">
                No games found for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Check the spelling or try a different title.
              </p>
            </div>
          )}

          {games.length > 0 && (
            <div>
              <div className="mb-5 flex items-center justify-between text-xs font-medium text-zinc-400">
                <span>
                  Showing {games.length}{" "}
                  {games.length === 1 ? "result" : "results"}
                </span>
                {isLoading && (
                  <span className="text-emerald-400">Updating...</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {games.map((game) => (
                  <Link
                    key={game.igdbId}
                    href={`/game/${game.slug}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/60 hover:bg-zinc-900 hover:shadow-xl hover:shadow-emerald-950/20"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                      {game.coverUrl ? (
                        <Image
                          src={game.coverUrl}
                          alt={game.name}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-900 px-3 text-center text-zinc-600">
                          <Gamepad2 className="h-8 w-8" />
                          <span className="text-xs font-medium">No cover</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
                      <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100 transition-colors group-hover:text-emerald-400">
                        {game.name}
                      </h2>
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                        <span>{game.releaseYear ?? "TBA"}</span>
                        {game.platforms.length > 0 && (
                          <span className="truncate text-zinc-500">
                            {game.platforms[0]}
                          </span>
                        )}
                      </div>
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
