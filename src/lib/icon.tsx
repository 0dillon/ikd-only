import { ImageResponse } from "next/og";

/** App icon: a paper "O" on terracotta, drawn at any size. */
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#d94e2a" }}>
        <div style={{ display: "flex", width: size * 0.56, height: size * 0.56, borderRadius: size, border: `${Math.max(2, size * 0.11)}px solid #faf9f6` }} />
      </div>
    ),
    { width: size, height: size },
  );
}
