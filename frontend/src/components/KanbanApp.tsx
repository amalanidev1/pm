"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError, getCurrentUser, signIn, signOut } from "@/lib/api";
import { KanbanBoard } from "@/components/KanbanBoard";

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

export const KanbanApp = () => {
  const [username, setUsername] = useState<string | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    getCurrentUser()
      .then(({ username: currentUsername }) => {
        if (isMounted) setUsername(currentUsername);
      })
      .catch((requestError: unknown) => {
        if (!isMounted) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          setUsername(null);
          return;
        }
        setError(errorText(requestError));
      })
      .finally(() => {
        if (isMounted) setIsCheckingSession(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setError("");
    try {
      const result = await signIn(
        String(formData.get("username")),
        String(formData.get("password"))
      );
      setUsername(result.username);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setUsername(null);
      setError("");
    } catch (requestError) {
      setError(errorText(requestError));
    }
  };

  if (isCheckingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-[var(--gray-text)]">
        Loading your workspace...
      </main>
    );
  }

  if (username) {
    return (
      <>
        {error && (
          <p role="alert" className="fixed right-5 top-5 z-50 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}
        <KanbanBoard onLogout={handleSignOut} persistChanges />
      </>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <form
        onSubmit={handleSignIn}
        className="w-full max-w-md rounded-3xl border border-[var(--stroke)] bg-white p-8 shadow-[var(--shadow)]"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--gray-text)]">
          Kanban Studio
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-[var(--navy-dark)]">
          Sign in
        </h1>
        <p className="mt-2 text-sm text-[var(--gray-text)]">
          Sign in to open your board. MVP credentials: user / password.
        </p>
        <label className="mt-6 block text-sm font-medium text-[var(--navy-dark)]">
          Username
          <input
            name="username"
            autoComplete="username"
            required
            className="mt-2 w-full rounded-xl border border-[var(--stroke)] px-3 py-2 outline-none focus:border-[var(--primary-blue)]"
          />
        </label>
        <label className="mt-4 block text-sm font-medium text-[var(--navy-dark)]">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-2 w-full rounded-xl border border-[var(--stroke)] px-3 py-2 outline-none focus:border-[var(--primary-blue)]"
          />
        </label>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-6 w-full rounded-full bg-[var(--secondary-purple)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
};
