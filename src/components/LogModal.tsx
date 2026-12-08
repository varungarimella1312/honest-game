"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { deleteLog, upsertLog } from "@/app/actions/logs";
import type { CompletionTier, LogStatus } from "@/db/schema";

export interface ExistingUserLog {
  id: number;
  status: LogStatus;
  rating: number | null;
  completionTier: CompletionTier | null;
  hoursPlayed: number | null;
  platform: string | null;
  reviewText: string | null;
  hasSpoiler: boolean;
}

interface LogModalProps {
  gameId: number;
  gameSlug: string;
  gameName: string;
  platforms: string[];
  isAuthenticated: boolean;
  existingLog: ExistingUserLog | null;
}

const STATUS_OPTIONS: Array<{ value: LogStatus; label: string }> = [
  { value: "PLAYED", label: "Played" },
  { value: "PLAYING", label: "Playing" },
  { value: "BACKLOG", label: "Backlog" },
  { value: "DROPPED", label: "Dropped" },
];

const TIER_OPTIONS: Array<{ value: CompletionTier; label: string }> = [
  { value: "MAIN_STORY", label: "Main Story" },
  { value: "COMPLETIONIST", label: "100%" },
  { value: "DROPPED", label: "Dropped" },
  { value: "ENDLESS", label: "Endless" },
];

const FALLBACK_PLATFORMS = [
  "PC",
  "PlayStation 5",
  "Xbox Series X|S",
  "Nintendo Switch",
  "Steam Deck",
  "Other",
];

function formatStatusLabel(status: LogStatus): string {
  return STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status;
}

export function LogModal({
  gameId,
  gameSlug,
  gameName,
  platforms,
  isAuthenticated,
  existingLog,
}: LogModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [status, setStatus] = useState<LogStatus>(
    existingLog?.status ?? "PLAYED"
  );
  const [rating, setRating] = useState<number | null>(
    existingLog?.rating ?? null
  );
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [completionTier, setCompletionTier] = useState<CompletionTier | null>(
    existingLog?.completionTier ?? null
  );
  const [hoursInput, setHoursInput] = useState<string>(
    existingLog?.hoursPlayed !== null && existingLog?.hoursPlayed !== undefined
      ? String(existingLog.hoursPlayed)
      : ""
  );
  const [platform, setPlatform] = useState<string>(
    existingLog?.platform ?? ""
  );
  const [reviewText, setReviewText] = useState<string>(
    existingLog?.reviewText ?? ""
  );
  const [hasSpoiler, setHasSpoiler] = useState<boolean>(
    existingLog?.hasSpoiler ?? false
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const platformChoices = Array.from(
    new Set([
      ...(platforms.length > 0 ? platforms : FALLBACK_PLATFORMS),
      ...(existingLog?.platform ? [existingLog.platform] : []),
    ])
  );

  function openModal() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    setStatus(existingLog?.status ?? "PLAYED");
    setRating(existingLog?.rating ?? null);
    setHoverRating(null);
    setCompletionTier(existingLog?.completionTier ?? null);
    setHoursInput(
      existingLog?.hoursPlayed !== null && existingLog?.hoursPlayed !== undefined
        ? String(existingLog.hoursPlayed)
        : ""
    );
    setPlatform(existingLog?.platform ?? "");
    setReviewText(existingLog?.reviewText ?? "");
    setHasSpoiler(existingLog?.hasSpoiler ?? false);
    setErrorMessage(null);
    setConfirmDelete(false);
    setIsOpen(true);
  }

  function closeModal() {
    if (isPending) {
      return;
    }
    setIsOpen(false);
    setConfirmDelete(false);
    setErrorMessage(null);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) {
        setIsOpen(false);
        setConfirmDelete(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, isPending]);

  function handleSave() {
    setErrorMessage(null);

    let parsedHours: number | null = null;
    const trimmedHours = hoursInput.trim();
    if (trimmedHours.length > 0) {
      const numeric = Number(trimmedHours);
      if (!Number.isFinite(numeric) || numeric < 0) {
        setErrorMessage("Enter a valid non-negative number of hours.");
        return;
      }
      parsedHours = numeric;
    }

    startTransition(async () => {
      const result = await upsertLog({
        gameId,
        gameSlug,
        status,
        rating,
        completionTier,
        hoursPlayed: parsedHours,
        platform: platform.trim() ? platform.trim() : null,
        reviewText: reviewText.trim() ? reviewText.trim() : null,
        hasSpoiler,
      });

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      setIsOpen(false);
      router.refresh();
    });
  }

  function handleDelete() {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteLog(gameId, gameSlug);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      setIsOpen(false);
      setConfirmDelete(false);
      router.refresh();
    });
  }

  const displayedRating = hoverRating ?? rating;

  return (
    <>
      <div className="mt-4 w-full max-w-[240px] md:max-w-none">
        <button
          type="button"
          onClick={openModal}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {existingLog ? (
            <Pencil className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          )}
          <span>Log or Review</span>
        </button>

        {existingLog && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-3 py-2 text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
            <Check
              className="h-3.5 w-3.5 text-[var(--accent)]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>
              {formatStatusLabel(existingLog.status)}
              {existingLog.rating !== null
                ? ` · ${existingLog.rating.toFixed(1)} ★`
                : ""}
            </span>
          </div>
        )}
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-sheet-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] sm:max-w-[540px] sm:rounded-2xl">
            <div className="flex justify-center pt-2.5 sm:hidden">
              <div className="h-1 w-9 rounded-full bg-[var(--border-strong)]" />
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="min-h-[34px] rounded-lg px-2 text-[15px] font-medium text-[var(--accent)] transition-opacity hover:opacity-80 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                Cancel
              </button>

              <div className="min-w-0 text-center">
                <h2
                  id="log-sheet-title"
                  className="truncate text-[15px] font-semibold text-[var(--text-primary)]"
                >
                  {existingLog ? "Edit Log" : "Log Playthrough"}
                </h2>
                <p className="truncate text-[12px] text-[var(--text-tertiary)]">
                  {gameName}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isPending}
                className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {isPending ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 motion-safe:animate-spin"
                      aria-hidden="true"
                    />
                    <span>Saving…</span>
                  </>
                ) : (
                  <span>Save</span>
                )}
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--danger)]"
                >
                  {errorMessage}
                </div>
              )}

              <div>
                <span className="mb-2 block text-[13px] font-medium text-[var(--text-secondary)]">
                  Status
                </span>
                <div
                  role="radiogroup"
                  aria-label="Play status"
                  className="grid grid-cols-4 rounded-xl bg-[var(--bg-fill-tertiary)] p-1"
                >
                  {STATUS_OPTIONS.map((option) => {
                    const isSelected = status === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setStatus(option.value)}
                        className={`min-h-[34px] rounded-lg px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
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
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                    Rating
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                      {displayedRating !== null
                        ? `${displayedRating.toFixed(1)} / 5`
                        : "Unrated"}
                    </span>
                    {rating !== null && (
                      <button
                        type="button"
                        onClick={() => setRating(null)}
                        className="text-[12px] font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
                  onMouseLeave={() => setHoverRating(null)}
                >
                  {Array.from({ length: 5 }).map((_, index) => {
                    const halfValue = index + 0.5;
                    const fullValue = index + 1;
                    const active = displayedRating ?? 0;
                    const isFull = active >= fullValue;
                    const isHalf = !isFull && active >= halfValue;

                    return (
                      <div
                        key={index}
                        className="relative flex h-8 w-8 items-center justify-center"
                      >
                        <Star
                          className="h-6 w-6 text-[var(--border-strong)]"
                          strokeWidth={1.7}
                          aria-hidden="true"
                        />
                        {isFull && (
                          <Star
                            className="pointer-events-none absolute h-6 w-6 fill-[var(--accent)] text-[var(--accent)]"
                            strokeWidth={1.7}
                            aria-hidden="true"
                          />
                        )}
                        {isHalf && (
                          <span className="pointer-events-none absolute inset-y-1 left-1 w-3 overflow-hidden">
                            <Star
                              className="h-6 w-6 fill-[var(--accent)] text-[var(--accent)]"
                              strokeWidth={1.7}
                              aria-hidden="true"
                            />
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={`Rate ${halfValue} stars`}
                          onMouseEnter={() => setHoverRating(halfValue)}
                          onClick={() =>
                            setRating((prev) =>
                              prev === halfValue ? null : halfValue
                            )
                          }
                          className="absolute inset-y-0 left-0 w-1/2 rounded-l focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        />
                        <button
                          type="button"
                          aria-label={`Rate ${fullValue} stars`}
                          onMouseEnter={() => setHoverRating(fullValue)}
                          onClick={() =>
                            setRating((prev) =>
                              prev === fullValue ? null : fullValue
                            )
                          }
                          className="absolute inset-y-0 right-0 w-1/2 rounded-r focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                    Completion Tier
                  </span>
                  {completionTier && (
                    <button
                      type="button"
                      onClick={() => setCompletionTier(null)}
                      className="text-[12px] font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div
                  role="radiogroup"
                  aria-label="Completion tier"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {TIER_OPTIONS.map((option) => {
                    const isSelected = completionTier === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() =>
                          setCompletionTier((prev) =>
                            prev === option.value ? null : option.value
                          )
                        }
                        className={`min-h-[38px] rounded-xl border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="log-hours"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                  >
                    Hours Played
                  </label>
                  <input
                    id="log-hours"
                    type="number"
                    min="0"
                    step="0.5"
                    inputMode="decimal"
                    value={hoursInput}
                    onChange={(event) => setHoursInput(event.target.value)}
                    placeholder="e.g. 42.5"
                    className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-[15px] text-[var(--text-primary)] tabular-nums placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="log-platform"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                  >
                    Platform
                  </label>
                  <select
                    id="log-platform"
                    value={platform}
                    onChange={(event) => setPlatform(event.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-[15px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none"
                  >
                    <option value="">Select platform</option>
                    {platformChoices.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="log-review"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  Review
                </label>
                <textarea
                  id="log-review"
                  rows={4}
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  placeholder="Share honest notes on pacing, mechanics, or story..."
                  className="w-full resize-y rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-4 py-2.5">
                <div>
                  <div className="text-[14px] font-medium text-[var(--text-primary)]">
                    Contains Spoilers
                  </div>
                  <div className="text-[12px] text-[var(--text-tertiary)]">
                    Blur review text until readers choose to reveal it
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hasSpoiler}
                  aria-label="Contains spoilers"
                  onClick={() => setHasSpoiler((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    hasSpoiler
                      ? "bg-[var(--accent)]"
                      : "bg-[var(--bg-fill-secondary)]"
                  }`}
                >
                  <span
                    className={`h-6 w-6 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${
                      hasSpoiler ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {existingLog && (
                <div className="border-t border-[var(--border-hairline)] pt-4">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      disabled={isPending}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-[14px] font-medium text-[var(--danger)] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--danger)]"
                    >
                      <Trash2
                        className="h-4 w-4"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>Remove Log</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3">
                      <span className="text-[13px] font-medium text-[var(--danger)]">
                        Remove your log and review for this game?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          disabled={isPending}
                          className="min-h-[32px] rounded-lg px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-fill-tertiary)]"
                        >
                          Keep
                        </button>
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={isPending}
                          className="min-h-[32px] rounded-lg bg-[var(--danger)] px-3 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                        >
                          Confirm Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
