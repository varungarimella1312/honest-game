"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { games, listItems, lists, profiles } from "@/db/schema";
import { createClient, ensureUserProfile } from "@/lib/supabase/server";

export interface CreateListResult {
  success?: boolean;
  listId?: number;
  error?: string;
}

export interface ListMutationResult {
  success?: boolean;
  error?: string;
}

export async function createList(
  title: string,
  description: string | null,
  isRanked: boolean
): Promise<CreateListResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to create a list." };
  }

  const trimmedTitle = title.trim();
  if (!trimmedTitle || trimmedTitle.length > 120) {
    return { error: "Enter a list title between 1 and 120 characters." };
  }

  const normalizedDescription =
    typeof description === "string" && description.trim().length > 0
      ? description.trim().slice(0, 1000)
      : null;

  try {
    const profile = await ensureUserProfile(user);

    const inserted = await db
      .insert(lists)
      .values({
        userId: user.id,
        title: trimmedTitle,
        description: normalizedDescription,
        isRanked: Boolean(isRanked),
      })
      .returning({ id: lists.id });

    const created = inserted[0];
    if (!created) {
      return { error: "Unable to create list." };
    }

    revalidatePath(`/u/${profile.username}`);
    revalidatePath("/");

    return { success: true, listId: created.id };
  } catch (error) {
    console.error("Failed to create list:", error);
    return { error: "Unable to create list right now. Please try again." };
  }
}

export async function addGameToList(
  listId: number,
  gameId: number,
  note?: string | null
): Promise<ListMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to update your lists." };
  }

  if (!Number.isInteger(listId) || listId <= 0) {
    return { error: "Invalid list identifier." };
  }

  if (!Number.isInteger(gameId) || gameId <= 0) {
    return { error: "Invalid game identifier." };
  }

  const normalizedNote =
    typeof note === "string" && note.trim().length > 0
      ? note.trim().slice(0, 500)
      : null;

  try {
    const [ownedListRows, gameRows, profileRows] = await Promise.all([
      db
        .select({ id: lists.id })
        .from(lists)
        .where(and(eq(lists.id, listId), eq(lists.userId, user.id)))
        .limit(1),
      db
        .select({ id: games.id, slug: games.slug })
        .from(games)
        .where(eq(games.id, gameId))
        .limit(1),
      db
        .select({ username: profiles.username })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1),
    ]);

    if (!ownedListRows[0]) {
      return { error: "List not found or permission denied." };
    }

    const game = gameRows[0];
    if (!game) {
      return { error: "Game record not found." };
    }

    const existingItem = await db
      .select({ id: listItems.id })
      .from(listItems)
      .where(and(eq(listItems.listId, listId), eq(listItems.gameId, gameId)))
      .limit(1);

    if (existingItem[0]) {
      return { error: "This game is already in that list." };
    }

    const maxPosRows = await db
      .select({
        maxPosition: sql<number>`coalesce(max(${listItems.position}), 0)`,
      })
      .from(listItems)
      .where(eq(listItems.listId, listId));

    const nextPosition = Number(maxPosRows[0]?.maxPosition ?? 0) + 1;

    await db.insert(listItems).values({
      listId,
      gameId,
      position: nextPosition,
      note: normalizedNote,
    });

    revalidatePath(`/lists/${listId}`);
    revalidatePath(`/game/${game.slug}`);
    if (profileRows[0]) {
      revalidatePath(`/u/${profileRows[0].username}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to add game to list:", error);
    return { error: "Unable to add game right now. Please try again." };
  }
}

export async function removeGameFromList(
  listId: number,
  gameId: number
): Promise<ListMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to update your lists." };
  }

  if (!Number.isInteger(listId) || listId <= 0) {
    return { error: "Invalid list identifier." };
  }

  if (!Number.isInteger(gameId) || gameId <= 0) {
    return { error: "Invalid game identifier." };
  }

  try {
    const [ownedListRows, gameRows, profileRows] = await Promise.all([
      db
        .select({ id: lists.id })
        .from(lists)
        .where(and(eq(lists.id, listId), eq(lists.userId, user.id)))
        .limit(1),
      db
        .select({ slug: games.slug })
        .from(games)
        .where(eq(games.id, gameId))
        .limit(1),
      db
        .select({ username: profiles.username })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1),
    ]);

    if (!ownedListRows[0]) {
      return { error: "List not found or permission denied." };
    }

    await db
      .delete(listItems)
      .where(and(eq(listItems.listId, listId), eq(listItems.gameId, gameId)));

    revalidatePath(`/lists/${listId}`);
    if (gameRows[0]) {
      revalidatePath(`/game/${gameRows[0].slug}`);
    }
    if (profileRows[0]) {
      revalidatePath(`/u/${profileRows[0].username}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to remove game from list:", error);
    return { error: "Unable to remove game right now. Please try again." };
  }
}
