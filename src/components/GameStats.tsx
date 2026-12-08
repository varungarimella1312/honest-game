import { Clock, Star } from "lucide-react";
import type { GameStatsData } from "@/lib/games";

function formatHours(hours: number | null): string {
  if (hours === null || Number.isNaN(hours)) {
    return "—";
  }
  const rounded = Math.round(hours * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} hrs`;
}

export function GameStats({ stats }: { stats: GameStatsData }) {
  const filledStars =
    stats.averageRating !== null ? Math.round(stats.averageRating) : 0;

  const formattedRating =
    stats.averageRating !== null ? stats.averageRating.toFixed(1) : "—";

  const ratingLabel =
    stats.averageRating !== null
      ? `Average rating ${formattedRating} out of 5 from ${stats.ratedCount} ${
          stats.ratedCount === 1 ? "rating" : "ratings"
        }`
      : "No ratings yet";

  return (
    <section aria-labelledby="game-metrics-heading">
      <h2
        id="game-metrics-heading"
        className="mb-3 text-[13px] font-semibold tracking-tight text-[var(--text-secondary)]"
      >
        Community Metrics
      </h2>

      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3.5">
            <span className="text-[28px] leading-none font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
              {formattedRating}
            </span>

            <div className="flex flex-col gap-1">
              <div
                className="flex items-center gap-1"
                role="img"
                aria-label={ratingLabel}
              >
                {Array.from({ length: 5 }).map((_, index) => {
                  const isFilled = index < filledStars;
                  return (
                    <Star
                      key={index}
                      className={`h-4 w-4 ${
                        isFilled
                          ? "fill-[var(--text-primary)] text-[var(--text-primary)]"
                          : "text-[var(--border-strong)]"
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  );
                })}
              </div>
              <span className="text-[12px] text-[var(--text-tertiary)] tabular-nums">
                {stats.ratedCount === 0
                  ? "No ratings yet"
                  : `${stats.ratedCount} ${
                      stats.ratedCount === 1 ? "rating" : "ratings"
                    }`}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-[20px] leading-tight font-semibold tracking-[-0.015em] text-[var(--text-primary)] tabular-nums">
              {stats.totalLogs}
            </div>
            <div className="text-[12px] text-[var(--text-tertiary)]">
              {stats.totalLogs === 1 ? "Total Log" : "Total Logs"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {stats.tierHours.map((tier) => (
            <div key={tier.tier} className="px-5 py-4">
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)]">
                <Clock
                  className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>{tier.label}</span>
              </div>
              <div className="mt-1.5 text-[22px] leading-tight font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {formatHours(tier.averageHours)}
              </div>
              <div className="mt-0.5 text-[12px] text-[var(--text-tertiary)] tabular-nums">
                {tier.entryCount === 0
                  ? "No timed logs"
                  : `${tier.entryCount} ${
                      tier.entryCount === 1 ? "timed log" : "timed logs"
                    }`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
