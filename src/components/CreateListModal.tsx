"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { createList } from "@/app/actions/lists";

export function CreateListModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isRanked, setIsRanked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function openModal() {
    setTitle("");
    setDescription("");
    setIsRanked(false);
    setErrorMessage(null);
    setIsOpen(true);
  }

  function closeModal() {
    if (isPending) {
      return;
    }
    setIsOpen(false);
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
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, isPending]);

  function handleCreate() {
    setErrorMessage(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMessage("Enter a title for your list.");
      return;
    }

    startTransition(async () => {
      const result = await createList(
        trimmedTitle,
        description.trim() ? description.trim() : null,
        isRanked
      );

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      setIsOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
        <span>New List</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-list-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] sm:max-w-[460px] sm:rounded-2xl">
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

              <h2
                id="create-list-title"
                className="text-[15px] font-semibold text-[var(--text-primary)]"
              >
                New List
              </h2>

              <button
                type="button"
                onClick={handleCreate}
                disabled={isPending}
                className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {isPending ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 motion-safe:animate-spin"
                      aria-hidden="true"
                    />
                    <span>Creating…</span>
                  </>
                ) : (
                  <span>Create</span>
                )}
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--danger)]"
                >
                  {errorMessage}
                </div>
              )}

              <div>
                <label
                  htmlFor="list-title"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  Title
                </label>
                <input
                  id="list-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Favorite Co-op Campaigns"
                  className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="list-description"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  Description
                </label>
                <textarea
                  id="list-description"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Optional context or criteria for this collection..."
                  className="w-full resize-y rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex min-h-[48px] items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-4 py-2.5">
                <div>
                  <div className="text-[14px] font-medium text-[var(--text-primary)]">
                    Ranked List
                  </div>
                  <div className="text-[12px] text-[var(--text-tertiary)]">
                    Display numbered rank badges for each game
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isRanked}
                  aria-label="Ranked list"
                  onClick={() => setIsRanked((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    isRanked
                      ? "bg-[var(--accent)]"
                      : "bg-[var(--bg-fill-secondary)]"
                  }`}
                >
                  <span
                    className={`h-6 w-6 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${
                      isRanked ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
