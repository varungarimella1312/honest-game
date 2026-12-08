import { and, avg, count, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { games, logs, type CompletionTier } from "@/db/schema";
import type { IgdbGameResult } from "@/lib/igdb";

export type GameRecord = typeof games.$inferSelect;

export interface TierHoursStat {
  tier: Extract<CompletionTier, "MAIN_STORY" | "COMPLETIONIST" | "DROPPED">;
  label: string;
  averageHours: number | null;
  entryCount: number;
}

export interface GameStatsData {
  totalLogs: number;
  ratedCount: number;
  averageRating: number | null;
  tierHours: TierHoursStat[];
}

interface RawIgdbGame {
  id: number;
  slug?: string;
  name: string;
  cover?: {
    image_id?: string;
    url?: string;
  };
  first_release_date?: number;
  summary?: string;
  platforms?: Array<{
    name?: string;
  }>;
}

interface TwitchTokenCache {
  accessToken: string;
  expiresAt: number;
}

const globalForIgdb = globalThis as unknown as {
  twitchTokenCache: TwitchTokenCache | undefined;
  twitchTokenPromise: Promise<string> | undefined;
};

function getTwitchCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Missing TWITCH_CLIENT_ID or TWITCH_CLIENT_SECRET");
  }

  return { clientId, clientSecret };
}

async function fetchTwitchToken(): Promise<string> {
  const { clientId, clientSecret } = getTwitchCredentials();
  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "client_credentials",
  });

  const response = await fetch(
    `https://id.twitch.tv/oauth2/token?${params.toString()}`,
    {
      method: "POST",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Twitch OAuth request failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    throw new Error("Twitch OAuth response missing access_token");
  }

  const expiresInMs = Math.max((data.expires_in ?? 3600) - 60, 60) * 1000;
  globalForIgdb.twitchTokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + expiresInMs,
  };

  return data.access_token;
}

async function getTwitchAccessToken(forceRefresh = false): Promise<string> {
  const cached = globalForIgdb.twitchTokenCache;
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.accessToken;
  }

  if (forceRefresh) {
    globalForIgdb.twitchTokenCache = undefined;
  }

  if (!globalForIgdb.twitchTokenPromise) {
    globalForIgdb.twitchTokenPromise = fetchTwitchToken().finally(() => {
      globalForIgdb.twitchTokenPromise = undefined;
    });
  }

  return globalForIgdb.twitchTokenPromise;
}

function buildCoverUrl(cover?: RawIgdbGame["cover"]): string | null {
  if (!cover) {
    return null;
  }

  if (cover.image_id) {
    return `https://images.igdb.com/igdb/image/upload/t_cover_big/${cover.image_id}.jpg`;
  }

  if (cover.url) {
    const normalized = cover.url.startsWith("//")
      ? `https:${cover.url}`
      : cover.url;
    return normalized.replace("/t_thumb/", "/t_cover_big/");
  }

  return null;
}

function normalizeGame(game: RawIgdbGame): IgdbGameResult {
  const releaseYear = game.first_release_date
    ? new Date(game.first_release_date * 1000).getUTCFullYear()
    : null;

  const platforms = (game.platforms ?? [])
    .map((platform) => platform.name)
    .filter((name): name is string => Boolean(name));

  return {
    igdbId: game.id,
    slug: game.slug ?? String(game.id),
    name: game.name,
    coverUrl: buildCoverUrl(game.cover),
    releaseYear,
    summary: game.summary ?? null,
    platforms,
  };
}

function sanitizeApicalypseString(value: string): string {
  return value
    .replace(/[\r\n;]+/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .trim();
}

async function queryIgdbSingleGame(whereClause: string): Promise<IgdbGameResult | null> {
  const { clientId } = getTwitchCredentials();
  const body = `fields id,slug,name,cover.image_id,cover.url,first_release_date,summary,platforms.name; where ${whereClause}; limit 1;`;

  let accessToken = await getTwitchAccessToken();
  let response = await fetch("https://api.igdb.com/v4/games", {
    method: "POST",
    headers: {
      "Client-ID": clientId,
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
      "Content-Type": "text/plain",
    },
    body,
    cache: "no-store",
  });

  if (response.status === 401) {
    accessToken = await getTwitchAccessToken(true);
    response = await fetch("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
        "Content-Type": "text/plain",
      },
      body,
      cache: "no-store",
    });
  }

  if (!response.ok) {
    throw new Error(`IGDB game lookup failed with status ${response.status}`);
  }

  const rawGames = (await response.json()) as RawIgdbGame[];
  if (!rawGames[0]) {
    return null;
  }

  return normalizeGame(rawGames[0]);
}

async function fetchIgdbGameBySlug(slug: string): Promise<IgdbGameResult | null> {
  const sanitized = sanitizeApicalypseString(slug);
  if (!sanitized) {
    return null;
  }

  const bySlug = await queryIgdbSingleGame(`slug = "${sanitized}"`);
  if (bySlug) {
    return bySlug;
  }

  if (/^\d+$/.test(sanitized)) {
    return queryIgdbSingleGame(`id = ${Number(sanitized)}`);
  }

  return null;
}

export async function getOrCacheGameBySlug(
  slug: string
): Promise<GameRecord | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return null;
  }

  const existing = await db
    .select()
    .from(games)
    .where(eq(games.slug, normalizedSlug))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const igdbGame = await fetchIgdbGameBySlug(normalizedSlug);
  if (!igdbGame) {
    return null;
  }

  const upserted = await db
    .insert(games)
    .values({
      igdbId: igdbGame.igdbId,
      slug: igdbGame.slug,
      name: igdbGame.name,
      coverUrl: igdbGame.coverUrl,
      releaseYear: igdbGame.releaseYear,
      summary: igdbGame.summary,
      platforms: igdbGame.platforms,
    })
    .onConflictDoUpdate({
      target: games.igdbId,
      set: {
        slug: igdbGame.slug,
        name: igdbGame.name,
        coverUrl: igdbGame.coverUrl,
        releaseYear: igdbGame.releaseYear,
        summary: igdbGame.summary,
        platforms: igdbGame.platforms,
        updatedAt: sql`now()`,
      },
    })
    .returning();

  return upserted[0] ?? null;
}

export async function getGameStats(gameId: number): Promise<GameStatsData> {
  const [summaryRows, tierRows] = await Promise.all([
    db
      .select({
        totalLogs: count(),
        averageRating: avg(logs.rating),
        ratedCount: count(logs.rating),
      })
      .from(logs)
      .where(eq(logs.gameId, gameId)),
    db
      .select({
        completionTier: logs.completionTier,
        averageHours: avg(logs.hoursPlayed),
        entryCount: count(logs.hoursPlayed),
      })
      .from(logs)
      .where(and(eq(logs.gameId, gameId), isNotNull(logs.hoursPlayed)))
      .groupBy(logs.completionTier),
  ]);

  const summary = summaryRows[0];
  const tierMap = new Map(
    tierRows.map((row) => [
      row.completionTier,
      {
        averageHours:
          row.averageHours !== null ? Number(row.averageHours) : null,
        entryCount: Number(row.entryCount),
      },
    ])
  );

  const tierDefinitions: Array<{
    tier: TierHoursStat["tier"];
    label: string;
  }> = [
    { tier: "MAIN_STORY", label: "Main Story" },
    { tier: "COMPLETIONIST", label: "100% Completion" },
    { tier: "DROPPED", label: "Dropped" },
  ];

  return {
    totalLogs: Number(summary?.totalLogs ?? 0),
    ratedCount: Number(summary?.ratedCount ?? 0),
    averageRating:
      summary?.averageRating !== null && summary?.averageRating !== undefined
        ? Number(summary.averageRating)
        : null,
    tierHours: tierDefinitions.map(({ tier, label }) => {
      const data = tierMap.get(tier);
      return {
        tier,
        label,
        averageHours: data?.averageHours ?? null,
        entryCount: data?.entryCount ?? 0,
      };
    }),
  };
}
