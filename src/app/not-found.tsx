import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-4">
      <h1 className="text-2xl font-semibold text-ink">Page not found</h1>
      <p className="text-ink-2">The page you asked for does not exist, or you do not have access to it.</p>
      <Link href="/" className="text-brand underline underline-offset-2">
        Go to the start page
      </Link>
    </main>
  );
}
