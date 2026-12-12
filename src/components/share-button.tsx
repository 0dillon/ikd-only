"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";

/** Shares the 9:16 card as a file where the phone allows it, otherwise downloads it. */
export function ShareButton({ image, filename, text, label = "Share Card", className = "btn" }: {
  image: string;
  filename: string;
  text: string;
  label?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function share() {
    setBusy(true);
    setNote(null);
    try {
      const response = await fetch(image);
      if (!response.ok) throw new Error("card");
      const blob = await response.blob();
      const file = new File([blob], filename, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
        setNote("Card saved to your downloads.");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setNote("Couldn't make the card. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={share} disabled={busy} aria-busy={busy}>
        <Share2 size={16} aria-hidden /> {busy ? "Making card" : label}
      </button>
      <span role="status" className="sr-only">{note}</span>
    </>
  );
}
