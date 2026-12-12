import type { SupabaseClient } from "@supabase/supabase-js";
import type { Feedback, Tables } from "../types";
import type { CountKind, Store, TableName, Where } from "./types";

// linkup_members.feedback is write-only, so it can't be part of "*".
const COLUMNS: Partial<Record<TableName, string>> = {
  linkup_members: "linkup_id,user_id,intro_note,status,no_show,created_at",
};
const COUNT_RPC: Record<CountKind, string> = {
  want: "spot_want_counts",
  going: "event_going_counts",
  filled: "linkup_filled_counts",
};

const check = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const filter = (query: any, where: Where) => {
  for (const [k, v] of Object.entries(where)) query = Array.isArray(v) ? query.in(k, v) : query.eq(k, v);
  return query;
};

export function supabaseStore(client: SupabaseClient): Store {
  return {
    async list<T extends TableName>(table: T, where: Where = {}) {
      const { data, error } = await filter(client.from(table).select(COLUMNS[table] ?? "*"), where);
      check(error);
      return (data ?? []) as Tables[T][];
    },
    async insert(table, row) {
      check((await client.from(table).insert(row as any)).error);
    },
    async update(table, where, patch) {
      check((await filter(client.from(table).update(patch as any), where)).error);
    },
    async upsert(table, row, keys) {
      check((await client.from(table).upsert(row as any, { onConflict: keys.join(",") })).error);
    },
    async remove(table, where) {
      check((await filter(client.from(table).delete(), where)).error);
    },
    async counts(kind) {
      const { data, error } = await client.rpc(COUNT_RPC[kind]);
      check(error);
      return new Map(((data ?? []) as { id: string; n: number }[]).map((r) => [r.id, Number(r.n)]));
    },
    async attendees(linkupId) {
      const { data, error } = await client.rpc("linkup_attendees", { lid: linkupId });
      if (error) return [];
      return ((data ?? []) as { user_id: string }[]).map((r) => r.user_id);
    },
    async myFeedback(linkupId) {
      const { data } = await client.rpc("my_feedback", { lid: linkupId });
      return (data ?? null) as Feedback | null;
    },
  };
}
