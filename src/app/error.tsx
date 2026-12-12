"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="space-y-3 py-16 text-center">
      <h1 className="text-3xl">Something broke</h1>
      <p className="text-muted">The page didn&apos;t load. Check your connection and try again.</p>
      <button type="button" className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
