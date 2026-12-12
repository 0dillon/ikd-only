/** Shared pieces for the generated 9:16 cards. Satori has no CSS variables, so colours live here. */
import { readFile } from "node:fs/promises";
import path from "node:path";

export const OG = { ink: "#111113", paper: "#faf9f6", accent: "#d94e2a", soft: "#cfc9bd" };
export const STORY = { width: 1080, height: 1920 };

const fontFile = (family: string, file: string) =>
  readFile(path.join(process.cwd(), "node_modules/@fontsource", family, "files", file));

export async function ogFonts() {
  const [serif, serifExt, sans] = await Promise.all([
    fontFile("newsreader", "newsreader-latin-600-normal.woff"),
    fontFile("newsreader", "newsreader-latin-ext-600-normal.woff"),
    fontFile("geist-sans", "geist-sans-latin-400-normal.woff"),
  ]);
  // Geist ships no latin-ext file, so the naira sign falls back to Newsreader.
  return [
    { name: "Newsreader", data: serif, weight: 600 as const },
    { name: "NewsreaderExt", data: serifExt, weight: 600 as const },
    { name: "Geist", data: sans, weight: 400 as const },
  ];
}

/** Inlines a remote photo, or returns null so the card falls back to a plain background. */
export async function inlineImage(url: string | undefined) {
  if (!url?.startsWith("https://")) return null;
  try {
    const response = await fetch(url, { headers: { "User-Agent": "OutsideIKD-cards/1.0" }, signal: AbortSignal.timeout(8000) });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/^image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
