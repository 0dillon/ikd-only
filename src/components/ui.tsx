import { Star } from "lucide-react";
import Link from "next/link";
import { PRICE_LABELS, VIBE_CHECK_FIELDS } from "@/lib/constants";
import type { Spot, VibeSummary } from "@/lib/types";
import { GoogleMark } from "./google-attribution";

export function Price({ tier }: { tier: number }) {
  return <span aria-label={`Budget ${tier} of 3`}>{PRICE_LABELS[tier]}</span>;
}

/** A live Google rating carries Google's mark; a preview figure says it is a sample. */
export function Rating({ spot, className = "" }: { spot: Spot; className?: string }) {
  const live = spot.google?.rating ?? null;
  const value = live ?? (spot.is_sample ? (spot.sample_rating ?? null) : null);
  if (value === null) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`}>
      <Star size={14} aria-hidden className="fill-current" />
      <strong className="font-semibold">{value.toFixed(1)}</strong>
      {live === null ? (
        <span className="opacity-80">sample rating</span>
      ) : (
        <>
          <span className="opacity-80">({spot.google!.reviewCount})</span>
          <GoogleMark />
        </>
      )}
    </span>
  );
}

/** Badges for things most locals said yes to. */
export function CheckBadges({ checks }: { checks: VibeSummary }) {
  const yes = VIBE_CHECK_FIELDS.filter((f) => (checks.pct[f.key] ?? 0) >= 60 && f.key !== "date_safe");
  if (!yes.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {yes.map((f) => (
        <li key={f.key} className="tag text-good">{f.badge}</li>
      ))}
    </ul>
  );
}

export function SectionHead({ title, href, action }: { title: string; href?: string; action?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 border-b border-ink pb-2">
      <h2 className="text-[1.6rem]">{title}</h2>
      {href && (
        <Link href={href} className="flex-none text-sm font-medium text-accent-strong underline-offset-4 hover:underline">
          {action}
        </Link>
      )}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</div>;
}

export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  return url ? (
    <img src={url} alt="" width={size} height={size} className="flex-none rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="grid flex-none place-items-center rounded-full bg-ink font-display text-surface"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Handle({ handle }: { handle: string | null }) {
  if (!handle) return null;
  // Sample handles don't exist, so they aren't linked anywhere.
  if (handle.endsWith(".sample")) return <span className="text-muted">@{handle}</span>;
  return (
    <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" className="text-accent-strong underline underline-offset-2">
      @{handle}
    </a>
  );
}
