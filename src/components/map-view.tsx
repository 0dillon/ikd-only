"use client";

import L from "leaflet";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { IKD_CENTRE } from "@/lib/constants";
import type { SpotView } from "@/lib/types";
import { Price, Rating } from "./ui";

const pin = (active: boolean) =>
  L.divIcon({ className: "", html: `<div class="ikd-pin" data-active="${active}"></div>`, iconSize: [26, 26], iconAnchor: [13, 31] });

export default function MapView({ spots }: { spots: SpotView[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const spot = spots.find((s) => s.id === selected);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.scrollIntoView({ block: "nearest" }), []);

  return (
    <div ref={box} className="relative h-[calc(100dvh-9rem)] min-h-[24rem] scroll-mt-16 overflow-hidden rounded border border-line">
      <MapContainer center={IKD_CENTRE} zoom={12} className="size-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {spots.map((s) => (
          <Marker
            key={s.id}
            position={[s.lat, s.lng]}
            icon={pin(s.id === selected)}
            title={s.name}
            eventHandlers={{ click: () => setSelected(s.id) }}
          />
        ))}
      </MapContainer>
      {spot && (
        <Link href={`/spots/${spot.slug}`} className="card card-link fixed inset-x-2 bottom-[4.5rem] z-[1000] flex gap-3 p-2 sm:right-auto sm:w-96 lg:absolute lg:bottom-6">
          {spot.photos[0] && <img src={spot.photos[0]} alt="" className="size-20 flex-none rounded object-cover" />}
          <span className="min-w-0">
            <span className="block font-display text-lg font-semibold leading-tight">{spot.name}</span>
            <span className="mt-1 flex flex-wrap gap-x-3 text-sm">
              <span>{spot.area}</span>
              <Price tier={spot.price_tier} />
              <Rating spot={spot} />
            </span>
            <span className="mt-1 block text-sm font-medium text-accent-strong">View spot</span>
          </span>
        </Link>
      )}
    </div>
  );
}
