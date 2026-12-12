"use client";

import { Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchMessages, sendMessage } from "@/app/actions";
import { formatTime } from "@/lib/time";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ActionError, useAction, useAuth } from "./auth";

type Message = Awaited<ReturnType<typeof fetchMessages>>[number];

export function Chat({ linkupId, initial, open }: { linkupId: string; initial: Message[]; open: boolean }) {
  const { me, demo } = useAuth();
  const { run, pending, error } = useAction();
  const [messages, setMessages] = useState(initial);
  const [body, setBody] = useState("");
  const list = useRef<HTMLOListElement>(null);

  const refresh = useCallback(async () => setMessages(await fetchMessages(linkupId)), [linkupId]);

  useEffect(() => {
    if (demo) {
      const timer = setInterval(refresh, 4000);
      return () => clearInterval(timer);
    }
    // Realtime applies the same row level security as a normal read.
    const client = supabaseBrowser();
    const channel = client
      .channel(`linkup-${linkupId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "linkup_messages", filter: `linkup_id=eq.${linkupId}` }, refresh)
      .subscribe();
    return () => void client.removeChannel(channel);
  }, [demo, linkupId, refresh]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length]);

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">This chat closes automatically 48 hours after the hangout.</p>
      <ol ref={list} aria-live="polite" className="max-h-80 space-y-3 overflow-y-auto rounded border border-line bg-raised p-3">
        {messages.length === 0 && <li className="text-sm text-muted">No messages yet. Say hello.</li>}
        {messages.map((m) => (
          <li key={m.id} className={m.user_id === me?.id ? "ml-10 rounded bg-accent-soft p-2" : "mr-10 rounded bg-panel p-2"}>
            <p className="text-xs text-muted">{m.author}, {formatTime(m.created_at)}</p>
            <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
          </li>
        ))}
      </ol>
      {open ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!body.trim()) return;
            run(() => sendMessage(linkupId, body), () => { setBody(""); refresh(); });
          }}
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">Message</span>
            <input className="field" maxLength={1000} placeholder="Message the group" value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <button className="btn btn-primary" disabled={pending || !body.trim()} aria-label="Send message">
            <Send size={17} aria-hidden />
          </button>
        </form>
      ) : (
        <p className="text-sm font-medium">This chat is closed.</p>
      )}
      <ActionError error={error} />
    </div>
  );
}
