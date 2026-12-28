import { addDays, isValidDate, lagosDate, lagosDayStartIso } from "./format";
import type { BookingWithShow } from "./types";

export interface ReportRange {
  from: string; // YYYY-MM-DD, inclusive
  to: string; // YYYY-MM-DD, inclusive
  fromIso: string;
  toIso: string; // exclusive
}

/** Reads ?from=&to= (Lagos dates). Defaults to the last 7 days; at most 93 days. */
export function readRange(sp: Record<string, string | string[] | undefined>): ReportRange {
  const today = lagosDate();
  let to = typeof sp.to === "string" && isValidDate(sp.to) ? sp.to : today;
  let from = typeof sp.from === "string" && isValidDate(sp.from) ? sp.from : addDays(to, -6);
  if (from > to) [from, to] = [to, from];
  if (addDays(from, 93) < to) from = addDays(to, -93);
  return { from, to, fromIso: lagosDayStartIso(from), toIso: lagosDayStartIso(addDays(to, 1)) };
}

export interface Totals {
  seatsOnline: number;
  seatsBoxOffice: number;
  ticketSales: number; // paid, excluding booking fees
  bookingFees: number;
  refundedCount: number;
  refundedAmount: number;
}

const empty = (): Totals => ({ seatsOnline: 0, seatsBoxOffice: 0, ticketSales: 0, bookingFees: 0, refundedCount: 0, refundedAmount: 0 });

function add(t: Totals, b: BookingWithShow) {
  if (b.status === "refunded") {
    t.refundedCount++;
    t.refundedAmount += b.amount;
    return;
  }
  if (b.source === "box_office") t.seatsBoxOffice += b.seats.length;
  else t.seatsOnline += b.seats.length;
  t.ticketSales += b.amount - b.fee;
  t.bookingFees += b.fee;
}

export function summarise(bookings: BookingWithShow[]) {
  const total = empty();
  const byFilm = new Map<string, Totals>();
  const byDay = new Map<string, Totals>();
  for (const b of bookings) {
    add(total, b);
    const day = lagosDate(new Date(b.startsAt));
    add(byFilm.get(b.filmTitle) ?? byFilm.set(b.filmTitle, empty()).get(b.filmTitle)!, b);
    add(byDay.get(day) ?? byDay.set(day, empty()).get(day)!, b);
  }
  return {
    total,
    byFilm: [...byFilm.entries()].sort((a, b) => b[1].ticketSales - a[1].ticketSales),
    byDay: [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])),
  };
}
