import { DAILY_SCHEDULE, FILMS, SCREENS } from "../seed-data";
import { HOLD_MINUTES, lagosDate, makeRef, nextDays } from "../format";
import type { Booking, Film, FilmStatus, HoldInput, HoldResult, Showtime, ShowtimeWithFilm, Store } from "../types";

/**
 * In-memory store used when Supabase isn't configured. Good for local demos;
 * data resets when the server restarts and isn't shared between Vercel instances.
 */
interface State {
  showtimes: Map<string, Showtime>;
  bookings: Map<string, Booking>; // by ref
  seededDays: Set<string>;
}

const g = globalThis as unknown as { __gcState?: State };
const state: State = (g.__gcState ??= { showtimes: new Map(), bookings: new Map(), seededDays: new Set() });

function ensureShowtimes() {
  for (const date of nextDays(7, lagosDate())) {
    if (state.seededDays.has(date)) continue;
    for (const [filmId, slots] of Object.entries(DAILY_SCHEDULE)) {
      for (const [time, screenId, price] of slots) {
        const id = `st-${filmId.replace("film-", "")}-${date}-${time.replace(":", "")}`;
        state.showtimes.set(id, { id, filmId, screenId, startsAt: new Date(`${date}T${time}:00+01:00`).toISOString(), price });
      }
    }
    state.seededDays.add(date);
  }
}

/** Deterministic "sold at the box office" seats so seat maps look realistic. */
function boxOfficeSeats(st: Showtime): string[] {
  const screen = SCREENS.find((s) => s.id === st.screenId);
  if (!screen) return [];
  let h = 0;
  for (const c of st.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const taken: string[] = [];
  screen.rows.forEach((row, ri) => {
    for (let n = 1; n <= screen.seatsPerRow; n++) {
      h = (h * 1103515245 + 12345) >>> 0;
      // back rows fill up first, like a real auditorium
      const chance = 0.08 + (ri / screen.rows.length) * 0.25;
      if ((h % 1000) / 1000 < chance) taken.push(`${row}${n}`);
    }
  });
  return taken;
}

function expireHolds() {
  const now = Date.now();
  for (const b of state.bookings.values()) {
    if (b.status === "held" && Date.parse(b.expiresAt) < now) b.status = "expired";
  }
}

function activeSeats(showtimeId: string, excludeRef?: string): string[] {
  expireHolds();
  const seats: string[] = [];
  for (const b of state.bookings.values()) {
    if (b.showtimeId !== showtimeId || b.ref === excludeRef) continue;
    if (b.status === "paid" || b.status === "held") seats.push(...b.seats);
  }
  return seats;
}

export const memoryStore: Store = {
  async listFilms(status?: FilmStatus) {
    return FILMS.filter((f) => !status || f.status === status);
  },
  async getFilmBySlug(slug) {
    return FILMS.find((f) => f.slug === slug) ?? null;
  },
  async listShowtimes(fromIso, toIso, filmId) {
    ensureShowtimes();
    const from = Date.parse(fromIso);
    const to = Date.parse(toIso);
    return [...state.showtimes.values()]
      .filter((s) => (!filmId || s.filmId === filmId) && Date.parse(s.startsAt) >= from && Date.parse(s.startsAt) < to)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },
  async getShowtime(id) {
    ensureShowtimes();
    const st = state.showtimes.get(id);
    if (!st) return null;
    const film = FILMS.find((f) => f.id === st.filmId) as Film;
    const screen = SCREENS.find((s) => s.id === st.screenId)!;
    return { ...st, film, screen } satisfies ShowtimeWithFilm;
  },
  async getTakenSeats(showtimeId) {
    const st = state.showtimes.get(showtimeId);
    if (!st) return [];
    return [...new Set([...boxOfficeSeats(st), ...activeSeats(showtimeId)])];
  },
  async holdSeats(input: HoldInput): Promise<HoldResult> {
    const st = await this.getShowtime(input.showtimeId);
    if (!st) return { ok: false, error: "Showtime not found." };
    if (Date.parse(st.startsAt) < Date.now()) return { ok: false, error: "This showtime has already started." };
    const taken = new Set(await this.getTakenSeats(input.showtimeId));
    const clash = input.seats.filter((s) => taken.has(s));
    if (clash.length) return { ok: false, error: "Some seats were just taken.", takenSeats: clash };
    const now = new Date();
    const booking: Booking = {
      id: crypto.randomUUID(),
      ref: makeRef(),
      showtimeId: input.showtimeId,
      seats: input.seats,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      amount: st.price * input.seats.length,
      status: "held",
      expiresAt: new Date(now.getTime() + HOLD_MINUTES * 60_000).toISOString(),
      paymentRef: null,
      checkedInAt: null,
      createdAt: now.toISOString(),
    };
    state.bookings.set(booking.ref, booking);
    return { ok: true, booking };
  },
  async getBookingByRef(ref) {
    expireHolds();
    return state.bookings.get(ref) ?? null;
  },
  async markPaid(ref, paymentRef) {
    const b = state.bookings.get(ref);
    if (!b) return null;
    if (b.status === "paid") return b;
    if (b.status === "expired") {
      // Payment landed after the hold ran out: keep it only if the seats are still free.
      const st = state.showtimes.get(b.showtimeId);
      const taken = new Set([...(st ? boxOfficeSeats(st) : []), ...activeSeats(b.showtimeId, ref)]);
      if (b.seats.some((s) => taken.has(s))) {
        b.status = "cancelled";
        b.paymentRef = paymentRef;
        return b;
      }
    }
    b.status = "paid";
    b.paymentRef = paymentRef;
    return b;
  },
};
