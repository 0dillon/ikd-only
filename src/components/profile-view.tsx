"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { signOut, updateProfile } from "@/app/actions";
import { INTERESTS, rankTitle } from "@/lib/constants";
import type { Profile, SpotView, LinkupView } from "@/lib/types";
import { ActionError, useAction } from "./auth";
import { LinkupCard, SpotCard } from "./cards";
import { ShareButton } from "./share-button";
import { Sheet } from "./sheet";
import { Avatar, Empty, Handle } from "./ui";

type Grouped = LinkupView & { group: "Upcoming" | "Pending" | "Past" };
type Tab = "linkups" | "saved" | "visited";

export function ProfileView({ me, isWoman, linkups, saved, visited, total }: {
  me: Profile;
  isWoman: boolean;
  linkups: Grouped[];
  saved: SpotView[];
  visited: SpotView[];
  total: number;
}) {
  const { run, pending, error } = useAction();
  const [tab, setTab] = useState<Tab>("linkups");
  const [editing, setEditing] = useState(false);
  const rank = rankTitle(visited.length, total);

  const save = (patch: Record<string, unknown>, done?: () => void) =>
    run(
      () => updateProfile({
        display_name: me.display_name, social_handle: me.social_handle, bio: me.bio,
        interests: me.interests, identifies_as_woman: isWoman, ...patch,
      }),
      done,
    );

  const toggle = (interest: string) =>
    save({ interests: me.interests.includes(interest) ? me.interests.filter((i) => i !== interest) : [...me.interests, interest] });

  return (
    <div className="space-y-7">
      <header className="space-y-3">
        <div className="flex items-center gap-4">
          <Avatar name={me.display_name} url={me.avatar_url} size={64} />
          <div className="min-w-0">
            <h1 className="text-3xl">{me.display_name}</h1>
            <p className="text-sm"><Handle handle={me.social_handle} /></p>
          </div>
        </div>
        {me.bio && <p>{me.bio}</p>}
        <dl className="flex gap-8">
          <div><dt className="text-xs text-muted">Show-up score</dt><dd className="font-display text-3xl font-semibold tabular-nums">{me.show_up_score}</dd></div>
          <div><dt className="text-xs text-muted">Linkups hosted</dt><dd className="font-display text-3xl font-semibold tabular-nums">{me.linkups_hosted}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}><Pencil size={14} aria-hidden /> Edit profile</button>
          {me.is_admin && <Link href="/admin" className="btn btn-sm">Admin</Link>}
          <button type="button" className="btn btn-sm" onClick={() => signOut()}>Sign out</button>
        </div>
        <fieldset>
          <legend className="label">Interests</legend>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((i) => (
              <button type="button" key={i} className="chip" aria-pressed={me.interests.includes(i)} disabled={pending} onClick={() => toggle(i)}>{i}</button>
            ))}
          </div>
        </fieldset>
        <ActionError error={error} />
      </header>

      <section className="space-y-3 rounded bg-ink p-5 text-surface">
        <h2 className="text-2xl">IKD Passport</h2>
        <p className="font-display text-4xl font-semibold">{rank}</p>
        <p className="tabular-nums">{visited.length} / {total} approved IKD spots visited</p>
        <div
          role="progressbar"
          aria-label="Spots visited"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={visited.length}
          className="h-3 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full bg-accent" style={{ width: `${total ? (visited.length / total) * 100 : 0}%` }} />
        </div>
        <ShareButton image="/api/og/passport" filename="ikd-passport.png" text={`I've visited ${visited.length} of ${total} spots in Ikorodu`} label="Share Passport" />
      </section>

      <section className="space-y-4">
        <div className="seg" role="tablist" aria-label="Your lists">
          {([["linkups", "My Linkups"], ["saved", "Saved Spots"], ["visited", "Visited"]] as [Tab, string][]).map(([key, label]) => (
            <button type="button" key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>

        {tab === "linkups" ? (
          linkups.length ? (
            (["Upcoming", "Pending", "Past"] as const).map((group) => {
              const list = linkups.filter((l) => l.group === group);
              return list.length ? (
                <div key={group} className="space-y-2">
                  <h3 className="text-lg">{group}</h3>
                  <div className="grid gap-3 md:grid-cols-2">{list.map((l) => <LinkupCard key={l.id} linkup={l} myInterests={me.interests} />)}</div>
                </div>
              ) : null;
            })
          ) : (
            <Empty>No linkups yet. <Link href="/outside?tab=linkups" className="underline">Find one.</Link></Empty>
          )
        ) : (tab === "saved" ? saved : visited).length ? (
          <div className="grid gap-4 sm:grid-cols-2">{(tab === "saved" ? saved : visited).map((s) => <SpotCard key={s.id} spot={s} />)}</div>
        ) : (
          <Empty>
            {tab === "saved" ? "Nothing saved yet." : "Tap Been Here on a spot to stamp your passport."}{" "}
            <Link href="/spots" className="underline">Browse spots.</Link>
          </Empty>
        )}
      </section>

      <Sheet open={editing} onClose={() => setEditing(false)} title="Edit profile">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            save({
              display_name: fd.get("display_name"), social_handle: fd.get("social_handle"), bio: fd.get("bio"),
              identifies_as_woman: fd.get("woman") === "on",
            }, () => setEditing(false));
          }}
        >
          <label className="block"><span className="label">Display name</span><input className="field" name="display_name" required maxLength={60} defaultValue={me.display_name} /></label>
          <label className="block"><span className="label">Instagram or X handle</span><input className="field" name="social_handle" maxLength={31} defaultValue={me.social_handle ?? ""} /></label>
          <label className="block"><span className="label">Bio</span><textarea className="field" name="bio" rows={3} maxLength={280} defaultValue={me.bio ?? ""} /></label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="woman" className="mt-1 size-5 accent-accent-strong" defaultChecked={isWoman} />
            <span>
              <span className="block text-sm font-medium">I am a woman</span>
              <span className="block text-xs text-muted">Private. Used only to open women-only linkups to you.</span>
            </span>
          </label>
          <ActionError error={error} />
          <button className="btn btn-primary w-full" disabled={pending}>Save</button>
        </form>
      </Sheet>
    </div>
  );
}
