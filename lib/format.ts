export const TZ = "Africa/Lagos";
export const HOLD_MINUTES = 10;
export const MAX_SEATS = 8;

/** YYYY-MM-DD for a moment, in Lagos time. */
export function lagosDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Start of a Lagos calendar day as an ISO string (Lagos is UTC+1 all year). */
export function lagosDayStartIso(date: string): string {
  return new Date(`${date}T00:00:00+01:00`).toISOString();
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00+01:00`);
  d.setUTCDate(d.getUTCDate() + n);
  return lagosDate(d);
}

export function nextDays(n: number, from = lagosDate()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(from, i));
}

export function isValidDate(s: string | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso))
    .toLowerCase();
}

export function formatDayShort(date: string): { weekday: string; day: string; month: string } {
  const d = new Date(`${date}T12:00:00+01:00`);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-NG", { timeZone: TZ, ...o }).format(d);
  return { weekday: part({ weekday: "short" }), day: part({ day: "numeric" }), month: part({ month: "short" }) };
}

export function formatDayLong(dateOrIso: string): string {
  const d = dateOrIso.length === 10 ? new Date(`${dateOrIso}T12:00:00+01:00`) : new Date(dateOrIso);
  return new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(d);
}

export function dayLabel(date: string, today = lagosDate()): string {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return formatDayShort(date).weekday;
}

export function naira(n: number): string {
  return "₦" + n.toLocaleString("en-NG");
}

export function runtime(mins: number): string {
  if (!mins) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function makeRef(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  for (const b of bytes) s += chars[b % chars.length];
  return `GC-${s}`;
}

export function formatReleaseDate(date: string): string {
  return new Intl.DateTimeFormat("en-NG", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${date}T12:00:00+01:00`),
  );
}

/** Request-time clock for server components (kept out of render bodies for the purity lint rule). */
export function nowMs(): number {
  return Date.now();
}

export function formatWeekday(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "long" }).format(new Date(iso));
}

export function formatDayMonth(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { timeZone: TZ, day: "numeric", month: "long" }).format(new Date(iso));
}
