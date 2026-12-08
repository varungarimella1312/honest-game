export interface IgdbGameResult {
  igdbId: number;
  slug: string;
  name: string;
  coverUrl: string | null;
  releaseYear: number | null;
  summary: string | null;
  platforms: string[];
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

function sanitizeApicalypseSearch(query: string): string {
  return query
    .replace(/[\r\n;]+/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .trim();
}

export async function searchIgdbGames(
  query: string,
  limit = 20
): Promise<IgdbGameResult[]> {
  const sanitizedQuery = sanitizeApicalypseSearch(query);
  if (!sanitizedQuery) {
    return [];
  }

  const clampedLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
  const { clientId } = getTwitchCredentials();
  const body = `search "${sanitizedQuery}"; fields id,slug,name,cover.image_id,cover.url,first_release_date,summary,platforms.name; limit ${clampedLimit};`;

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
    throw new Error(`IGDB search failed with status ${response.status}`);
  }

  const rawGames = (await response.json()) as RawIgdbGame[];
  return rawGames.map(normalizeGame);
}
