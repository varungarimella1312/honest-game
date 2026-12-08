import { Suspense } from "react";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Gamepad2, LogOut, User } from "lucide-react";
import { createClient, ensureUserProfile } from "@/lib/supabase/server";

async function signOutAction() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

async function NavbarAuth() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-[34px] items-center justify-center rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        Sign In
      </Link>
    );
  }

  let username = (user.email ?? "player").split("@")[0]?.toLowerCase() || "player";

  try {
    const profile = await ensureUserProfile(user);
    username = profile.username;
  } catch (error) {
    console.error("Failed to load user profile in Navbar:", error);
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/u/${username}`}
        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-fill-tertiary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <User
          className="h-3.5 w-3.5 text-[var(--text-secondary)]"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <span className="max-w-[140px] truncate">{username}</span>
      </Link>

      <form action={signOutAction}>
        <button
          type="submit"
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-fill-tertiary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </form>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-glass)] backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-13 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        <Link
          href="/"
          className="inline-flex min-h-[34px] items-center gap-2 rounded-lg px-1 text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <Gamepad2
            className="h-[18px] w-[18px] text-[var(--text-primary)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Honest Game</span>
        </Link>

        <Suspense
          fallback={
            <div
              className="h-[34px] w-20 rounded-full bg-[var(--bg-fill-tertiary)]"
              aria-hidden="true"
            />
          }
        >
          <NavbarAuth />
        </Suspense>
      </nav>
    </header>
  );
}
