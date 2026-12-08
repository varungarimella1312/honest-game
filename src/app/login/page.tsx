"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackError =
    searchParams.get("error") === "auth_callback_failed"
      ? "Authentication could not be completed. Please try signing in again."
      : null;

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(callbackError);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setNoticeMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Enter a valid email address.");
      return;
    }

    if (mode === "signup" && password.length < 6) {
      setErrorMessage("Choose a password with at least 6 characters.");
      return;
    }

    if (!password) {
      setErrorMessage("Enter your password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        router.push("/");
        router.refresh();
        return;
      }

      const redirectUrl = `${window.location.origin}/auth/callback`;
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setNoticeMessage(
        "Check your email for a confirmation link, then sign in to your account."
      );
      setPassword("");
    } catch {
      setErrorMessage("Unable to reach authentication service. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col">
      <div className="mb-6">
        <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
          {mode === "signin" ? "Sign In" : "Create Account"}
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
          {mode === "signin"
            ? "Sign in to log completions, write reviews, and manage your game lists."
            : "Create an Honest Game account with your email to start tracking."}
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] p-5 sm:p-6">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-6 grid grid-cols-2 rounded-xl bg-[var(--bg-fill-tertiary)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            onClick={() => switchMode("signin")}
            className={`min-h-[34px] rounded-lg px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              mode === "signin"
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => switchMode("signup")}
            className={`min-h-[34px] rounded-lg px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              mode === "signup"
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-[13px] leading-snug font-medium text-[var(--danger)]"
            >
              {errorMessage}
            </div>
          )}

          {noticeMessage && (
            <div
              role="status"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px] leading-snug text-[var(--text-primary)]"
            >
              {noticeMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Email
            </label>
            <div className="relative flex items-center rounded-xl bg-[var(--bg-canvas)] ring-1 ring-inset ring-[var(--border-hairline)] transition-colors focus-within:ring-2 focus-within:ring-[var(--accent)]">
              <input
                id="auth-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                className="h-11 w-full bg-transparent px-3.5 pr-10 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
              />
              {email && (
                <button
                  type="button"
                  onClick={() => setEmail("")}
                  aria-label="Clear email"
                  className="mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-fill-tertiary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <div className="relative flex items-center rounded-xl bg-[var(--bg-canvas)] ring-1 ring-inset ring-[var(--border-hairline)] transition-colors focus-within:ring-2 focus-within:ring-[var(--accent)]">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  mode === "signin" ? "Enter password" : "At least 6 characters"
                }
                className="h-11 w-full bg-transparent px-3.5 pr-11 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-fill-tertiary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.8} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="h-4 w-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
                <span>
                  {mode === "signin" ? "Signing In…" : "Creating Account…"}
                </span>
              </>
            ) : (
              <span>{mode === "signin" ? "Sign In" : "Create Account"}</span>
            )}
          </button>
        </form>
      </div>

      <p className="mt-5 text-center text-[13px] text-[var(--text-tertiary)]">
        Prefer to browse first?{" "}
        <Link
          href="/"
          className="font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Back to Search
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[400px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-grouped)] p-6">
            <div className="h-7 w-32 rounded bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
            <div className="mt-6 h-11 w-full rounded-xl bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
            <div className="mt-4 h-11 w-full rounded-xl bg-[var(--bg-fill-tertiary)] motion-safe:animate-pulse" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
