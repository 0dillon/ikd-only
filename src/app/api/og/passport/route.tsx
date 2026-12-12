import { ImageResponse } from "next/og";
import { rankTitle } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { OG, STORY, ogFonts } from "@/lib/og";

/** Built from the signed-in person's own check-ins, so the numbers can't be typed into a URL. */
export async function GET() {
  const db = await getDb();
  if (!db.me) return new Response("Sign in first", { status: 401 });
  const [spots, interactions] = await Promise.all([db.spots(), db.interactions()]);
  const visited = spots.filter((s) => interactions.some((i) => i.spot_id === s.id && i.visited));
  const share = spots.length ? visited.length / spots.length : 0;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: OG.ink, color: OG.paper, padding: "140px 80px 100px", fontFamily: "Geist, NewsreaderExt" }}>
        <div style={{ display: "flex", fontSize: 42, color: OG.accent }}>IKD Passport</div>
        <div style={{ display: "flex", fontSize: 40, marginTop: 24, color: OG.soft }}>{db.me.display_name}</div>
        <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 136, lineHeight: 1.02, marginTop: 40 }}>{rankTitle(visited.length, spots.length)}</div>
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 90 }}>
          <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 300, lineHeight: 1 }}>{String(visited.length)}</div>
          <div style={{ display: "flex", fontSize: 64, marginLeft: 24, color: OG.soft }}>{`of ${spots.length} spots`}</div>
        </div>
        <div style={{ display: "flex", width: "100%", height: 28, background: "#3a3936", marginTop: 40 }}>
          <div style={{ display: "flex", width: `${Math.round(share * 100)}%`, height: 28, background: OG.accent }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 60, fontSize: 40 }}>
          {visited.slice(0, 6).map((s) => (
            <div key={s.id} style={{ display: "flex", marginTop: 14 }}>{s.name}</div>
          ))}
        </div>
        <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 60, marginTop: "auto" }}>Outside IKD</div>
      </div>
    ),
    { ...STORY, fonts: await ogFonts(), headers: { "cache-control": "private, no-store" } },
  );
}
