"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ListPlus, Loader2, Trash2 } from "lucide-react";
import { addGameToList, removeGameFromList } from "@/app/actions/lists";

export interface UserListSummary {
  id: number;
  title: string;
  isRanked: boolean;
  hasGame: boolean;
}

interface AddToListButtonProps {
  gameId: number;
  gameName: string;
  username: string;
  lists: UserListSummary[];
}

export function AddToListButton({
  gameId,
  gameName,
  username,
  lists,
}: AddToListButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function openModal() {
    const firstAvailable = lists.find((list) => !list.hasGame) ?? null;
    setSelectedListId(firstAvailable?.id ?? null);
    setNote("");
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

  function handleAdd() {
    if (!selectedListId) {
      setErrorMessage("Select a list to add this game.");
      return;
    }

    setErrorMessage(null);
    startTransition(async () => {
      const result = await addGameToList(
        selectedListId,
        gameId,
        note.trim() ? note.trim() : null
      );

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      setIsOpen(false);
      router.refresh();
    });
  }

  function handleRemove(listId: number) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await removeGameFromList(listId, gameId);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <>
      <div className="mt-2.5 w-full max-w-[240px] md:max-w-none">
        <button
          type="button"
          onClick={openModal}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-4 py-2 text-[14px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-fill-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ListPlus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
          <span>Add to List</span>
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-to-list-title"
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

              <div className="min-w-0 text-center">
                <h2
                  id="add-to-list-title"
                  className="text-[15px] font-semibold text-[var(--text-primary)]"
                >
                  Add to List
                </h2>
                <p className="truncate text-[12px] text-[var(--text-tertiary)]">
                  {gameName}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={isPending || !selectedListId}
                className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {isPending ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 motion-safe:animate-spin"
                      aria-hidden="true"
                    />
                    <span>Adding…</span>
                  </>
                ) : (
                  <span>Add</span>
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

              {lists.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] px-5 py-8 text-center">
                  <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                    No Lists Yet
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                    Create a custom list on your profile to organize games.
                  </p>
                  <Link
                    href={`/u/${username}`}
                    onClick={() => setIsOpen(false)}
                    className="mt-4 inline-flex min-h-[36px] items-center justify-center rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    Go to Profile
                  </Link>
                </div>
              ) : (
                <>
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] divide-y divide-[var(--border-hairline)]">
                    {lists.map((list) => {
                      const isSelected = selectedListId === list.id;

                      if (list.hasGame) {
                        return (
                          <div
                            key={list.id}
                            className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Check
                                className="h-4 w-4 shrink-0 text-[var(--accent)]"
                                strokeWidth={2.2}
                                aria-hidden="true"
                              />
                              <span className="truncate text-[15px] font-medium text-[var(--text-primary)]">
                                {list.title}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemove(list.id)}
                              disabled={isPending}
                              aria-label={`Remove from ${list.title}`}
                              className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-bg)] disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={list.id}
                          type="button"
                          onClick={() => setSelectedListId(list.id)}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[var(--bg-fill-tertiary)] ${
                            isSelected ? "bg-[var(--accent-soft)]" : ""
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[15px] font-medium text-[var(--text-primary)]">
                              {list.title}
                            </div>
                            {list.isRanked && (
                              <div className="text-[12px] text-[var(--text-tertiary)]">
                                Ranked List
                              </div>
                            )}
                          </div>
                          {isSelected && (
                            <Check
                              className="h-4 w-4 shrink-0 text-[var(--accent)]"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedListId && (
                    <div>
                      <label
                        htmlFor="list-item-note"
                        className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
                      >
                        Note (Optional)
                      </label>
                      <input
                        id="list-item-note"
                        type="text"
                        maxLength={500}
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder="Why this game belongs in the list..."
                        className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
