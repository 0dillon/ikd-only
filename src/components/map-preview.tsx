import Link from "next/link";
import type { SpotView } from "@/lib/types";
import { Price, Rating } from "./ui";

/** A linked spot without its own coordinates and no live location sits at the area centre. */
export const isApproximate = (s: SpotView) => s.coords_from_google && !s.google?.location;

export function MapPreview({ spot }: { spot: SpotView }) {
  return (
    <Link href={`/spots/${spot.slug}`} className="card card-link fixed inset-x-2 bottom-[4.5rem] z-[1000] flex gap-3 p-2 sm:right-auto sm:w-96 lg:absolute lg:bottom-8">
      {spot.photos[0] && <img src={spot.photos[0]} alt="" className="size-20 flex-none rounded object-cover" />}
      <span className="min-w-0">
        <span className="block font-display text-lg font-semibold leading-tight">{spot.name}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-sm">
          <span>{spot.area}</span>
          <Price tier={spot.price_tier} />
          <Rating spot={spot} />
        </span>
        {isApproximate(spot) && <span className="block text-xs text-muted">Approximate location</span>}
        <span className="mt-1 block text-sm font-medium text-accent-strong">View spot</span>
      </span>
    </Link>
  );
}
