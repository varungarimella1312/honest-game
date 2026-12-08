import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { profiles } from "@/db/schema";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
          }
        },
      },
    }
  );
}

function buildBaseUsername(email?: string): string {
  const prefix = (email ?? "player").split("@")[0] ?? "player";
  const normalized = prefix.toLowerCase().replace(/[^a-z0-9_]/g, "");
  const trimmed = normalized.slice(0, 20);
  return trimmed.length >= 2 ? trimmed : "player";
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === "23505";
}

function buildDeterministicSuffixes(
  base: string,
  userId: string
): string[] {
  const cleanId = userId.replace(/[^a-z0-9]/gi, "").toLowerCase();
  const candidates = [base];

  if (cleanId.length >= 4) {
    candidates.push(`${base}_${cleanId.slice(0, 4)}`);
  }
  if (cleanId.length >= 6) {
    candidates.push(`${base}_${cleanId.slice(0, 6)}`);
  }
  if (cleanId.length >= 8) {
    candidates.push(`${base}_${cleanId.slice(0, 8)}`);
  }

  for (let index = 2; index <= 10; index++) {
    candidates.push(`${base}_${index}`);
  }

  return candidates;
}

async function findAvailableUsername(
  base: string,
  userId: string
): Promise<string> {
  const candidates = buildDeterministicSuffixes(base, userId);

  for (const candidate of candidates) {
    const taken = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.username, candidate))
      .limit(1);

    if (!taken[0]) {
      return candidate;
    }
  }

  const cleanId = userId.replace(/[^a-z0-9]/gi, "").toLowerCase();
  return `${base}_${cleanId || "user"}`;
}

export async function ensureUserProfile(user: User) {
  const existing = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const baseUsername = buildBaseUsername(user.email);
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : null;

  const fallbackCandidates = buildDeterministicSuffixes(baseUsername, user.id);

  for (let attempt = 0; attempt < fallbackCandidates.length; attempt++) {
    const candidate =
      attempt === 0
        ? await findAvailableUsername(baseUsername, user.id)
        : fallbackCandidates[attempt];

    try {
      const inserted = await db
        .insert(profiles)
        .values({
          id: user.id,
          username: candidate,
          avatarUrl,
        })
        .onConflictDoNothing({ target: profiles.id })
        .returning();

      if (inserted[0]) {
        return inserted[0];
      }

      const afterConflict = await db
        .select()
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      if (afterConflict[0]) {
        return afterConflict[0];
      }
    } catch (error) {
      if (isUniqueViolation(error) && attempt < fallbackCandidates.length - 1) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Unable to provision unique profile username");
}

export async function getCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const profile = await ensureUserProfile(user);
  return { user, profile };
}
