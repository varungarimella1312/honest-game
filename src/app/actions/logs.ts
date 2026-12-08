"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  games,
  logs,
  type CompletionTier,
  type LogStatus,
} from "@/db/schema";
import { createClient, ensureUserProfile } from "@/lib/supabase/server";

const VALID_STATUSES: ReadonlySet<LogStatus> = new Set([
  "PLAYED",
  "PLAYING",
  "BACKLOG",
  "DROPPED",
]);

const VALID_TIERS: ReadonlySet<CompletionTier> = new Set([
  "MAIN_STORY",
  "COMPLETIONIST",
  "DROPPED",
  "ENDLESS",
]);

export interface UpsertLogInput {
  gameId: number;
  gameSlug: string;
  status: LogStatus;
  rating: number | null;
  completionTier: CompletionTier | null;
  hoursPlayed: number | null;
  platform: string | null;
  reviewText: string | null;
  hasSpoiler: boolean;
}

export interface ActionResult {
  success?: boolean;
  error?: string;
}

function validateRating(rating: number | null): {
  valid: boolean;
  value: number | null;
} {
  if (rating === null) {
    return { valid: true, value: null };
  }

  if (
    typeof rating !== "number" ||
    !Number.isFinite(rating) ||
    rating < 0.5 ||
    rating > 5.0
  ) {
    return { valid: false, value: null };
  }

  const doubled = rating * 2;
  if (Math.abs(doubled - Math.round(doubled)) > 1e-9) {
    return { valid: false, value: null };
  }

  return { valid: true, value: Math.round(doubled) / 2 };
}

export async function upsertLog(input: UpsertLogInput): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to log or review games." };
  }

  if (!Number.isInteger(input.gameId) || input.gameId <= 0) {
    return { error: "Invalid game identifier." };
  }

  if (!VALID_STATUSES.has(input.status)) {
    return { error: "Select a valid play status." };
  }

  const parsedRating = validateRating(input.rating);
  if (!parsedRating.valid) {
    return { error: "Rating must be between 0.5 and 5.0 in 0.5 increments." };
  }

  const completionTier =
    input.completionTier && VALID_TIERS.has(input.completionTier)
      ? input.completionTier
      : input.completionTier === null
        ? null
        : null;

  if (input.completionTier !== null && !VALID_TIERS.has(input.completionTier)) {
    return { error: "Select a valid completion tier." };
  }

  let hoursPlayed: number | null = null;
  if (input.hoursPlayed !== null) {
    if (
      typeof input.hoursPlayed !== "number" ||
      !Number.isFinite(input.hoursPlayed) ||
      input.hoursPlayed < 0 ||
      input.hoursPlayed > 100000
    ) {
      return { error: "Hours played must be 0 or greater." };
    }
    hoursPlayed = Math.round(input.hoursPlayed * 10) / 10;
  }

  const platform =
    typeof input.platform === "string" && input.platform.trim().length > 0
      ? input.platform.trim().slice(0, 80)
      : null;

  const reviewText =
    typeof input.reviewText === "string" && input.reviewText.trim().length > 0
      ? input.reviewText.trim().slice(0, 5000)
      : null;

  const hasSpoiler = reviewText ? Boolean(input.hasSpoiler) : false;

  try {
    await ensureUserProfile(user);

    const gameRows = await db
      .select({ id: games.id, slug: games.slug })
      .from(games)
      .where(eq(games.id, input.gameId))
      .limit(1);

    const game = gameRows[0];
    if (!game) {
      return { error: "Game record not found." };
    }

    const existing = await db
      .select({ id: logs.id })
      .from(logs)
      .where(and(eq(logs.userId, user.id), eq(logs.gameId, game.id)))
      .limit(1);

    if (existing[0]) {
      await db
        .update(logs)
        .set({
          status: input.status,
          rating: parsedRating.value,
          completionTier,
          hoursPlayed,
          platform,
          reviewText,
          hasSpoiler,
          loggedAt: sql`now()`,
        })
        .where(and(eq(logs.id, existing[0].id), eq(logs.userId, user.id)));
    } else {
      await db.insert(logs).values({
        userId: user.id,
        gameId: game.id,
        status: input.status,
        rating: parsedRating.value,
        completionTier,
        hoursPlayed,
        platform,
        reviewText,
        hasSpoiler,
      });
    }

    revalidatePath(`/game/${game.slug}`);
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to save log:", error);
    return { error: "Unable to save your log right now. Please try again." };
  }
}

export async function deleteLog(
  gameId: number,
  gameSlug: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to manage your logs." };
  }

  if (!Number.isInteger(gameId) || gameId <= 0) {
    return { error: "Invalid game identifier." };
  }

  try {
    await db
      .delete(logs)
      .where(and(eq(logs.userId, user.id), eq(logs.gameId, gameId)));

    revalidatePath(`/game/${gameSlug}`);
    revalidatePath("/");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete log:", error);
    return { error: "Unable to remove your log right now. Please try again." };
  }
}
