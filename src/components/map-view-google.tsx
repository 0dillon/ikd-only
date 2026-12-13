"use client";

import { AdvancedMarker, APIProvider, Map } from "@vis.gl/react-google-maps";
import { useEffect, useRef, useState } from "react";
import { IKD_BOUNDS, IKD_CENTRE, IKD_MIN_ZOOM } from "@/lib/constants";
import { GOOGLE_MAPS_KEY } from "@/lib/env";
import type { SpotView } from "@/lib/types";
import { MapPreview } from "./map-preview";
import { Empty } from "./ui";

// AdvancedMarker needs a map ID. DEMO_MAP_ID is Google's ID for trying things out.
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

// Once Google rejects the key its library stays broken, and building a new map would crash the page.
let keyRejected = false;

export default function MapViewGoogle({ spots }: { spots: SpotView[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(keyRejected);
  const spot = spots.find((s) => s.id === selected);
  const box = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a promise here, which React would treat as a clean-up.
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest" });
  }, []);
  useEffect(() => {
    // Google calls this global when it rejects the key, possibly after this view has closed.
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      keyRejected = true;
      setFailed(true);
    };
  }, []);

  // No fallback to another map: these pins and cards can carry Google content.
  if (failed) return <Empty>The map couldn&apos;t load. Switch to List to keep browsing.</Empty>;

  return (
    <div ref={box} className="relative h-[calc(100dvh-9rem)] min-h-[24rem] scroll-mt-16 overflow-hidden rounded border border-line">
      <APIProvider apiKey={GOOGLE_MAPS_KEY} onError={() => setFailed(true)}>
        <Map defaultCenter={{ lat: IKD_CENTRE[0], lng: IKD_CENTRE[1] }} defaultZoom={IKD_MIN_ZOOM} minZoom={IKD_MIN_ZOOM} restriction={{ latLngBounds: IKD_BOUNDS }} mapId={MAP_ID} gestureHandling="greedy">
          {spots.map((s) => (
            <AdvancedMarker key={s.id} position={{ lat: s.lat, lng: s.lng }} title={s.name} onClick={() => setSelected(s.id)}>
              <div className="ikd-pin" data-active={s.id === selected} />
            </AdvancedMarker>
          ))}
        </Map>
      </APIProvider>
      {spot && <MapPreview spot={spot} />}
    </div>
  );
}
