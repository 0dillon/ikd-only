import type { Feedback, Tables } from "../types";

export type TableName = keyof Tables;
export type Where = Record<string, string | boolean | number | string[]>;
export type CountKind = "want" | "going" | "filled";

/** The few operations the app needs. Supabase and the sample store both implement it. */
export interface Store {
  list<T extends TableName>(table: T, where?: Where): Promise<Tables[T][]>;
  /** A list of rows is saved together or not at all. */
  insert<T extends TableName>(table: T, row: Partial<Tables[T]> | Partial<Tables[T]>[]): Promise<void>;
  update<T extends TableName>(table: T, where: Where, patch: Partial<Tables[T]>): Promise<void>;
  upsert<T extends TableName>(table: T, row: Partial<Tables[T]>, keys: string[]): Promise<void>;
  remove<T extends TableName>(table: T, where: Where): Promise<void>;
  counts(kind: CountKind): Promise<Map<string, number>>;
  attendees(linkupId: string): Promise<string[]>;
  myFeedback(linkupId: string): Promise<Feedback | null>;
}
