"use client";

import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { IKD_BOUNDS, IKD_CENTRE, IKD_MIN_ZOOM } from "@/lib/constants";
import type { SpotView } from "@/lib/types";
import { MapPreview } from "./map-preview";

const pin = (active: boolean) =>
  L.divIcon({ className: "", html: `<div class="ikd-pin" data-active="${active}"></div>`, iconSize: [26, 26], iconAnchor: [13, 31] });

// Preview mode only: shown when there is no Google Maps key, so no Google content is ever on it.
export default function MapView({ spots }: { spots: SpotView[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const spot = spots.find((s) => s.id === selected);
  const box = useRef<HTMLDivElement>(null);
  // Braces matter: newer browsers return a promise here, which React would treat as a clean-up.
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div ref={box} className="relative h-[calc(100dvh-9rem)] min-h-[24rem] scroll-mt-16 overflow-hidden rounded border border-line">
      <MapContainer
        center={IKD_CENTRE}
        zoom={IKD_MIN_ZOOM}
        minZoom={IKD_MIN_ZOOM}
        maxBounds={[[IKD_BOUNDS.south, IKD_BOUNDS.west], [IKD_BOUNDS.north, IKD_BOUNDS.east]]}
        maxBoundsViscosity={1}
        className="size-full" scrollWheelZoom>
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
      {spot && <MapPreview spot={spot} />}
    </div>
  );
}
