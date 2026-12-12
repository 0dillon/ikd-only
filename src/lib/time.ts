/** Every time in the app is shown and entered in Lagos time (UTC+1, no daylight saving). */
export const TZ = "Africa/Lagos";
const OFFSET = "+01:00";

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...opts });

export const formatDay = (d: string | Date) =>
  fmt({ weekday: "short", day: "numeric", month: "short" }).format(new Date(d)).replace(",", "");
export const formatTime = (d: string | Date) =>
  fmt({ hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d)).toUpperCase();
export const formatWhen = (d: string | Date) => `${formatDay(d)}, ${formatTime(d)}`;

/** YYYY-MM-DD as seen in Lagos. */
export const lagosKey = (d: Date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export function lagosAt(daysFromToday: number, hour: number, now = new Date()) {
  const day = new Date(`${lagosKey(now)}T00:00:00${OFFSET}`);
  return new Date(day.getTime() + (daysFromToday * 24 + hour) * 3_600_000).toISOString();
}

/** Turns a datetime-local value typed in Ikorodu into an ISO timestamp. */
export function fromLocalInput(value: string) {
  const d = new Date(`${value}:00${OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export type EventBucket = "Tonight" | "This Weekend" | "Upcoming";

export function eventBucket(startsAt: string, now = new Date()): EventBucket {
  const key = lagosKey(new Date(startsAt));
  if (key <= lagosKey(now)) return "Tonight";
  const today = new Date(`${lagosKey(now)}T12:00:00${OFFSET}`);
  const toSunday = (7 - today.getUTCDay()) % 7;
  const sunday = lagosKey(new Date(today.getTime() + toSunday * 86_400_000));
  return key <= sunday ? "This Weekend" : "Upcoming";
}

export const hoursFrom = (iso: string, hours: number) => new Date(new Date(iso).getTime() + hours * 3_600_000);
