import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-3 py-16 text-center">
      <h1 className="text-3xl">We couldn&apos;t find that</h1>
      <p className="text-muted">It may have been removed, or it is not approved yet.</p>
      <Link href="/spots" className="btn">Browse spots</Link>
    </div>
  );
}
