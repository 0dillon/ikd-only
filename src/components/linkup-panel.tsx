"use client";

import Link from "next/link";
import { useState } from "react";
import { cancelLinkup, decideRequest, giveFeedback, leaveLinkup, markNoShow, requestJoin } from "@/app/actions";
import type { Db } from "@/lib/db";
import { ActionError, useAction, useAuth } from "./auth";
import { Chat } from "./chat";
import { Avatar, Handle, SectionHead } from "./ui";

type Detail = NonNullable<Awaited<ReturnType<Db["linkupDetail"]>>>;

export function LinkupPanel({ detail }: { detail: Detail }) {
  const { linkup, isHost, membership, pending: requests, attendees } = detail;
  const { me, askSignIn } = useAuth();
  const { run, pending, error } = useAction();
  const [intro, setIntro] = useState("");

  const inside = isHost || membership === "approved";
  const cancelled = linkup.status === "cancelled";
  const closed = linkup.status !== "open" || detail.started;

  return (
    <div className="space-y-6">
      {cancelled && <p className="rounded bg-accent-soft p-3 text-sm">The host cancelled this linkup.</p>}

      {!inside && !cancelled && (
        <section className="space-y-2">
          {membership === "pending" ? (
            <p role="status" className="rounded bg-panel p-3 text-sm">Request sent, waiting for host approval.</p>
          ) : membership === "declined" ? (
            <p role="status" className="rounded bg-panel p-3 text-sm">The host couldn&apos;t fit you in this time.</p>
          ) : closed ? (
            <p className="rounded bg-panel p-3 text-sm">{linkup.status === "full" ? "This linkup is full." : "This linkup has already started."}</p>
          ) : linkup.women_only && me && !detail.isWoman ? (
            <p className="rounded bg-panel p-3 text-sm">
              This linkup is for women only. If that is you, say so on your <Link className="underline" href="/profile">profile</Link>.
            </p>
          ) : (
            <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (!me) return askSignIn(); run(() => requestJoin(linkup.id, intro)); }}>
              <label className="block">
                <span className="label">One line about you</span>
                <input className="field" required minLength={4} maxLength={200} value={intro} onChange={(e) => setIntro(e.target.value)} placeholder="New in Agric, here for the food" />
              </label>
              <button className="btn btn-primary w-full" disabled={pending}>Request to Join</button>
            </form>
          )}
          {membership === "pending" && (
            <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => leaveLinkup(linkup.id))}>Withdraw request</button>
          )}
        </section>
      )}

      {isHost && !cancelled && !detail.started && (
        <section>
          <SectionHead title={`Requests (${requests.length})`} />
          {requests.length === 0 && <p className="text-sm text-muted">No requests waiting.</p>}
          <ul className="space-y-3">
            {requests.map(({ profile, intro_note, user_id }) => (
              <li key={user_id} className="card space-y-2 p-3">
                <div className="flex gap-3">
                  <Avatar name={profile.display_name} url={profile.avatar_url} />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{profile.display_name}</p>
                    <p><Handle handle={profile.social_handle} /></p>
                    <p className="text-muted">Show-up score {profile.show_up_score}. {profile.interests.join(", ")}</p>
                  </div>
                </div>
                <p className="border-l-2 border-accent pl-3 text-sm">{intro_note}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="btn btn-primary" disabled={pending} onClick={() => run(() => decideRequest(linkup.id, user_id, "approved"))}>Approve</button>
                  <button type="button" className="btn" disabled={pending} onClick={() => run(() => decideRequest(linkup.id, user_id, "declined"))}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {inside && detail.feedbackDue && (
        <section className="space-y-3 rounded border-2 border-ink p-4">
          <h2 className="text-xl">Did everyone show up and keep it respectful?</h2>
          {detail.feedback ? (
            <p role="status" className="text-sm">Thanks. Your answer is private.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-3">
              <button type="button" className="btn" disabled={pending} onClick={() => run(() => giveFeedback(linkup.id, "positive"))}>Yes, all good</button>
              <button type="button" className="btn" disabled={pending} onClick={() => run(() => giveFeedback(linkup.id, "no_show"))}>Someone didn&apos;t show</button>
              <button type="button" className="btn" disabled={pending} onClick={() => run(() => giveFeedback(linkup.id, "issue"))}>There was a problem</button>
            </div>
          )}
          {isHost && attendees.length > 1 && (
            <ul className="space-y-1.5">
              {attendees.filter((a) => a.id !== linkup.host_id).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>{a.display_name}</span>
                  <button type="button" className="btn btn-sm" disabled={pending || detail.noShows.includes(a.id)} onClick={() => run(() => markNoShow(linkup.id, a.id))}>
                    {detail.noShows.includes(a.id) ? "Marked absent" : "Mark no-show"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {inside && (
        <section>
          <SectionHead title="Group chat" />
          <Chat linkupId={linkup.id} initial={detail.messages} open={detail.chatOpen} />
        </section>
      )}

      <ActionError error={error} />

      {membership === "approved" && !isHost && !detail.started && (
        <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => leaveLinkup(linkup.id))}>Leave linkup</button>
      )}
      {isHost && !cancelled && !detail.started && (
        <button type="button" className="btn btn-sm" disabled={pending} onClick={() => confirm("Cancel this linkup for everyone?") && run(() => cancelLinkup(linkup.id))}>
          Cancel linkup
        </button>
      )}
    </div>
  );
}
