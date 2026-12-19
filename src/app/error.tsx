"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-4">
      <h1 className="text-2xl font-semibold text-ink">Something went wrong</h1>
      <p className="text-ink-2">The page could not be loaded. Try again, and tell the school office if it keeps happening.</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 rounded-md bg-brand px-4 py-2.5 font-medium text-white hover:bg-brand-strong"
      >
        Try again
      </button>
    </main>
  );
}
