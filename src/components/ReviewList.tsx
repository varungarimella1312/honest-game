"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, MessageSquare, Star } from "lucide-react";
import type { CompletionTier, LogStatus } from "@/db/schema";

export interface ReviewEntry {
  id: number;
  username: string;
  rating: number | null;
  status: LogStatus;
  completionTier: CompletionTier | null;
  hoursPlayed: number | null;
  platform: string | null;
  reviewText: string;
  hasSpoiler: boolean;
  formattedDate: string;
}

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

function buildContextParts(review: ReviewEntry): string[] {
  const parts: string[] = [];

  if (review.hoursPlayed !== null && review.platform) {
    parts.push(`${formatHours(review.hoursPlayed)} on ${review.platform}`);
  } else if (review.hoursPlayed !== null) {
    parts.push(formatHours(review.hoursPlayed));
  } else if (review.platform) {
    parts.push(review.platform);
  }

  if (review.completionTier) {
    parts.push(TIER_LABELS[review.completionTier]);
  } else {
    parts.push(STATUS_LABELS[review.status]);
  }

  return parts;
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, index) => {
          const fullThreshold = index + 1;
          const halfThreshold = index + 0.5;
          const isFull = rating >= fullThreshold;
          const isHalf = !isFull && rating >= halfThreshold;

          return (
            <span
              key={index}
              className="relative inline-flex h-3.5 w-3.5 items-center justify-center"
            >
              <Star
                className="h-3.5 w-3.5 text-[var(--border-strong)]"
                strokeWidth={1.75}
              />
              {isFull && (
                <Star
                  className="absolute inset-0 h-3.5 w-3.5 fill-[var(--text-primary)] text-[var(--text-primary)]"
                  strokeWidth={1.75}
                />
              )}
              {isHalf && (
                <span className="absolute inset-y-0 left-0 w-[7px] overflow-hidden">
                  <Star
                    className="h-3.5 w-3.5 fill-[var(--text-primary)] text-[var(--text-primary)]"
                    strokeWidth={1.75}
                  />
                </span>
              )}
            </span>
          );
        })}
      </div>
      <span className="text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
        {rating.toFixed(1)}
      </span>
    </div>
  );
}

function ReviewCard({ review }: { review: ReviewEntry }) {
  const [isRevealed, setIsRevealed] = useState(false);
  const contextParts = buildContextParts(review);
  const isHidden = review.hasSpoiler && !isRevealed;

  return (
    <article className="px-5 py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={`/u/${review.username}`}
            className="truncate text-[15px] font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {review.username}
          </Link>
          <span className="text-[12px] text-[var(--text-tertiary)] tabular-nums">
            · {review.formattedDate}
          </span>
        </div>

        {review.rating !== null && <ReviewStars rating={review.rating} />}
      </div>

      {contextParts.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
            {contextParts.join(" • ")}
          </span>
          {review.hasSpoiler && (
            <span className="inline-flex items-center rounded-full border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--danger)]">
              Spoiler
            </span>
          )}
        </div>
      )}

      {isHidden ? (
        <div className="relative mt-3 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
          <p
            aria-hidden="true"
            className="pointer-events-none select-none whitespace-pre-line text-[15px] leading-[1.6] text-[var(--text-secondary)] opacity-50 blur-[6px]"
          >
            {review.reviewText}
          </p>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-1.5 text-[13px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-fill-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
              <span>Reveal Spoiler</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-[1.6] text-[var(--text-secondary)]">
          {review.reviewText}
        </p>
      )}
    </article>
  );
}

type ReviewFilter = "all" | "completed_tier" | "ten_plus_hours";

const FILTER_OPTIONS: Array<{ value: ReviewFilter; label: string }> = [
  { value: "all", label: "All Reviews" },
  { value: "completed_tier", label: "Main Story / 100%" },
  { value: "ten_plus_hours", label: "10+ Hours Played" },
];

export function ReviewList({ reviews }: { reviews: ReviewEntry[] }) {
  const [filter, setFilter] = useState<ReviewFilter>("all");

  if (reviews.length === 0) {
    return (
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
          Log your playthrough to be the first to share a spoiler-safe review.
        </p>
      </div>
    );
  }

  const filteredReviews = reviews.filter((review) => {
    if (filter === "completed_tier") {
      return (
        review.completionTier === "MAIN_STORY" ||
        review.completionTier === "COMPLETIONIST"
      );
    }
    if (filter === "ten_plus_hours") {
      return review.hoursPlayed !== null && review.hoursPlayed >= 10;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter reviews"
          className="inline-flex flex-wrap gap-1 rounded-xl bg-[var(--bg-fill-tertiary)] p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFilter(option.value)}
                className={`min-h-[32px] rounded-lg px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  isSelected
                    ? "bg-[var(--bg-canvas)] text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {filter !== "all" && (
          <span className="text-[12px] text-[var(--text-tertiary)] tabular-nums">
            Showing {filteredReviews.length} of {reviews.length}
          </span>
        )}
      </div>

      {filteredReviews.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-6 py-10 text-center">
          <p className="text-[15px] font-semibold text-[var(--text-primary)]">
            No Reviews Match This Filter
          </p>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Try viewing all reviews for this game.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-4 inline-flex min-h-[34px] items-center justify-center rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            All Reviews
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] divide-y divide-[var(--border-hairline)]">
          {filteredReviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </div>
  );
}
