import { Suspense } from "react";
import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { Activity } from "lucide-react";
import {
  ActivityCard,
  HomeSearchShell,
  type ActivityItem,
} from "@/components/ActivityCard";
import { db } from "@/db";
import { games, logs, profiles } from "@/db/schema";

const ACTIVITY_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function ActivityFeedSkeleton() {
  return (
    <section
      aria-label="Recent Activity"
      className="mt-12 border-t border-[var(--border-hairline)] pt-8"
    >
      <div className="mb-4 h-6 w-36 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] motion-safe:animate-pulse"
          />
        ))}
      </div>
    </section>
  );
}

async function RecentActivityFeed() {
  await connection();

  let items: ActivityItem[] = [];

  try {
    const rows = await db
      .select({
        id: logs.id,
        username: profiles.username,
        status: logs.status,
        rating: logs.rating,
        completionTier: logs.completionTier,
        hoursPlayed: logs.hoursPlayed,
        platform: logs.platform,
        reviewText: logs.reviewText,
        hasSpoiler: logs.hasSpoiler,
        loggedAt: logs.loggedAt,
        gameSlug: games.slug,
        gameName: games.name,
        gameCoverUrl: games.coverUrl,
        gameReleaseYear: games.releaseYear,
      })
      .from(logs)
      .innerJoin(profiles, eq(logs.userId, profiles.id))
      .innerJoin(games, eq(logs.gameId, games.id))
      .orderBy(desc(logs.loggedAt))
      .limit(20);

    items = rows.map((row) => ({
      id: row.id,
      username: row.username,
      status: row.status,
      rating: row.rating,
      completionTier: row.completionTier,
      hoursPlayed: row.hoursPlayed,
      platform: row.platform,
      reviewText: row.reviewText,
      hasSpoiler: row.hasSpoiler,
      formattedDate: ACTIVITY_DATE_FORMATTER.format(row.loggedAt),
      gameSlug: row.gameSlug,
      gameName: row.gameName,
      gameCoverUrl: row.gameCoverUrl,
      gameReleaseYear: row.gameReleaseYear,
    }));
  } catch (error) {
    console.error("Failed to load recent activity feed:", error);
  }

  return (
    <section
      aria-labelledby="recent-activity-heading"
      className="mt-12 border-t border-[var(--border-hairline)] pt-8"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="recent-activity-heading"
          className="text-[20px] leading-tight font-semibold tracking-[-0.015em] text-[var(--text-primary)]"
        >
          Recent Activity
        </h2>
        <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums">
          {items.length} {items.length === 1 ? "Entry" : "Entries"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-12 text-center">
          <Activity
            className="mx-auto h-7 w-7 text-[var(--text-tertiary)]"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
            No Recent Activity Yet
          </p>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Search for a game above to log your first playthrough or review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <ActivityCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Home() {
  return (
    <HomeSearchShell>
      <Suspense fallback={<ActivityFeedSkeleton />}>
        <RecentActivityFeed />
      </Suspense>
    </HomeSearchShell>
  );
}
