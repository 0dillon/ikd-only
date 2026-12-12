import { ImageResponse } from "next/og";
import { PRICE_LABELS } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { OG, STORY, inlineImage, ogFonts } from "@/lib/og";
import { creditFor } from "@/lib/photos";

export async function GET(_: Request, { params }: RouteContext<"/api/og/spot/[slug]">) {
  const spot = await (await getDb()).spot((await params).slug);
  if (!spot || spot.status !== "approved") return new Response("Not found", { status: 404 });

  const [photo, fonts] = await Promise.all([inlineImage(spot.photos[0]), ogFonts()]);
  const credit = photo ? creditFor(spot.photos[0]) : null;
  const line = (spot.is_spot_of_day && spot.spot_of_day_tagline) || spot.editorial_verdict || "";
  const rating = spot.google_synced_at && spot.google_rating !== null
    ? `${Number(spot.google_rating).toFixed(1)} from ${spot.google_review_count} Google reviews`
    : "";

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: OG.ink, color: OG.paper, fontFamily: "Geist, NewsreaderExt" }}>
        {photo ? (
          <img src={photo} alt="" width={1080} height={1060} style={{ objectFit: "cover" }} />
        ) : (
          <div style={{ display: "flex", width: 1080, height: 1060, background: OG.accent }} />
        )}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "64px 72px" }}>
          <div style={{ display: "flex", fontSize: 34, color: OG.accent }}>{spot.is_spot_of_day ? "Spot of the day" : "A spot in Ikorodu"}</div>
          <div style={{ display: "flex", fontFamily: "Newsreader, NewsreaderExt", fontSize: spot.name.length > 18 ? 92 : 118, lineHeight: 1.02, marginTop: 20 }}>{spot.name}</div>
          <div style={{ display: "flex", fontSize: 38, marginTop: 24, color: OG.soft }}>{`${spot.area}, ${PRICE_LABELS[spot.price_tier]}`}</div>
          <div style={{ display: "flex", fontSize: 44, lineHeight: 1.35, marginTop: 36 }}>{line}</div>
          {rating ? <div style={{ display: "flex", fontSize: 32, marginTop: 28, color: OG.soft }}>{rating}</div> : null}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "auto" }}>
            <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 56 }}>Outside IKD</div>
            {credit ? <div style={{ display: "flex", fontSize: 22, color: OG.soft }}>{`Stand-in photo: ${credit.author}, ${credit.licence}`}</div> : null}
          </div>
        </div>
      </div>
    ),
    { ...STORY, fonts, headers: { "cache-control": "public, max-age=300" } },
  );
}
