import { DAILY_SCHEDULE, FILMS, SCREENS } from "../seed-data";
import { HOLD_MINUTES, lagosDate, makeRef, nextDays } from "../format";
import type { Booking, BookingWithShow, Film, FilmStatus, HoldInput, HoldResult, Screen, Showtime, ShowtimeStats, ShowtimeWithFilm, Store } from "../types";

/**
 * In-memory store used when Supabase isn't configured. Good for local demos;
 * data resets when the server restarts and isn't shared between Vercel instances.
 */
interface State {
  films: Film[];
  screens: Screen[];
  showtimes: Map<string, Showtime>;
  bookings: Map<string, Booking>; // by ref
  seededDays: Set<string>;
  emailed: Set<string>;
}

const g = globalThis as unknown as { __gcState3?: State };
const state: State = (g.__gcState3 ??= {
  films: FILMS.map((f) => ({ ...f })),
  screens: SCREENS,
  showtimes: new Map(),
  bookings: new Map(),
  seededDays: new Set(),
  emailed: new Set(),
});

/** Deterministic "sold at the box office" seats so seat maps look realistic. */
function simulatedBoxOffice(st: Showtime): string[] {
  const screen = state.screens.find((s) => s.id === st.screenId);
  if (!screen) return [];
  let h = 0;
  for (const c of st.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const taken: string[] = [];
  screen.rows.forEach((row, ri) => {
    for (let n = 1; n <= screen.seatsPerRow; n++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const chance = 0.08 + (ri / screen.rows.length) * 0.25; // back rows fill first
      if ((h % 1000) / 1000 < chance) taken.push(`${row}${n}`);
    }
  });
  return taken;
}

function newBooking(st: Showtime, seats: string[], fields: Partial<Booking>): Booking {
  const now = new Date();
  return {
    id: crypto.randomUUID(), ref: makeRef(), showtimeId: st.id, seats, customerName: "", customerEmail: "", customerPhone: "",
    amount: st.price * seats.length, fee: 0, status: "held", source: "online", expiresAt: now.toISOString(), paymentRef: null,
    checkedInAt: null, refundedAt: null, createdAt: now.toISOString(), ...fields,
  };
}

function ensureShowtimes() {
  for (const date of nextDays(7, lagosDate())) {
    if (state.seededDays.has(date)) continue;
    for (const [filmId, slots] of Object.entries(DAILY_SCHEDULE)) {
      for (const [time, screenId, price] of slots) {
        const id = `st-${filmId.replace("film-", "")}-${date}-${time.replace(":", "")}`;
        const st: Showtime = { id, filmId, screenId, startsAt: new Date(`${date}T${time}:00+01:00`).toISOString(), price };
        state.showtimes.set(id, st);
        const seats = simulatedBoxOffice(st);
        if (seats.length) {
          const b = newBooking(st, seats, { status: "paid", source: "box_office", customerName: "Box office" });
          b.ref = `BO-${b.ref.slice(3)}`;
          state.bookings.set(b.ref, b);
        }
      }
    }
    state.seededDays.add(date);
  }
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

function withFilm(st: Showtime): ShowtimeWithFilm {
  return { ...st, film: state.films.find((f) => f.id === st.filmId)!, screen: state.screens.find((s) => s.id === st.screenId)! };
}

export const memoryStore: Store = {
  async listFilms(status?: FilmStatus) {
    return state.films.filter((f) => !status || f.status === status);
  },
  async getFilmBySlug(slug) {
    return state.films.find((f) => f.slug === slug) ?? null;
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
    return st ? withFilm(st) : null;
  },
  async getTakenSeats(showtimeId) {
    ensureShowtimes();
    return [...new Set(activeSeats(showtimeId))];
  },
  async holdSeats(input: HoldInput): Promise<HoldResult> {
    const st = await this.getShowtime(input.showtimeId);
    if (!st) return { ok: false, error: "Showtime not found." };
    if (Date.parse(st.startsAt) < Date.now()) return { ok: false, error: "This showtime has already started." };
    const taken = new Set(await this.getTakenSeats(input.showtimeId));
    const clash = input.seats.filter((s) => taken.has(s));
    if (clash.length) return { ok: false, error: "Some seats were just taken.", takenSeats: clash };
    const booking = newBooking(st, input.seats, {
      customerName: input.customerName, customerEmail: input.customerEmail, customerPhone: input.customerPhone,
      fee: Math.max(0, input.fee), amount: st.price * input.seats.length + Math.max(0, input.fee),
      expiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString(),
    });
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
    if (b.status === "paid" || b.status === "refunded") return b;
    if (b.status === "expired") {
      // Payment landed after the hold ran out: keep it only if the seats are still free.
      const taken = new Set(activeSeats(b.showtimeId, ref));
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

  // ---- staff ----
  async listScreens() {
    return state.screens;
  },
  async listShowtimeStats(fromIso, toIso) {
    const list = await this.listShowtimes(fromIso, toIso);
    expireHolds();
    return list.map((st): ShowtimeStats => {
      const s = withFilm(st);
      const stats = { capacity: s.screen.rows.length * s.screen.seatsPerRow, soldOnline: 0, soldBoxOffice: 0, held: 0, checkedIn: 0 };
      for (const b of state.bookings.values()) {
        if (b.showtimeId !== st.id) continue;
        if (b.status === "held") stats.held += b.seats.length;
        if (b.status !== "paid") continue;
        if (b.source === "box_office") stats.soldBoxOffice += b.seats.length;
        else stats.soldOnline += b.seats.length;
        if (b.checkedInAt) stats.checkedIn += b.seats.length;
      }
      return { ...s, ...stats };
    });
  },
  async listBookingsForShowtime(showtimeId) {
    ensureShowtimes();
    expireHolds();
    return [...state.bookings.values()]
      .filter((b) => b.showtimeId === showtimeId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async sellAtBoxOffice(showtimeId, seats) {
    const st = await this.getShowtime(showtimeId);
    if (!st) return { ok: false, error: "Showtime not found." };
    const taken = new Set(await this.getTakenSeats(showtimeId));
    const clash = seats.filter((s) => taken.has(s));
    if (clash.length) return { ok: false, error: "Some seats were just taken.", takenSeats: clash };
    const b = newBooking(st, seats, { status: "paid", source: "box_office", customerName: "Box office" });
    b.ref = `BO-${b.ref.slice(3)}`;
    state.bookings.set(b.ref, b);
    return { ok: true, booking: b };
  },
  async checkIn(ref) {
    expireHolds();
    const b = state.bookings.get(ref);
    if (!b) return { booking: null, admitted: false };
    const before = { ...b };
    if (b.status === "paid" && !b.checkedInAt) {
      b.checkedInAt = new Date().toISOString();
      return { booking: b, admitted: true };
    }
    return { booking: before, admitted: false };
  },
  async createShowtime({ filmId, screenId, startsAt, price }) {
    ensureShowtimes();
    const st: Showtime = { id: `st-${crypto.randomUUID()}`, filmId, screenId, startsAt, price };
    state.showtimes.set(st.id, st);
    return st;
  },
  async deleteShowtime(id) {
    const used = [...state.bookings.values()].some(
      (b) => b.showtimeId === id && (b.status === "paid" || b.status === "held"),
    );
    if (used) return { ok: false, error: "Tickets have been sold for this showing, so it can't be deleted." };
    for (const [ref, b] of state.bookings) if (b.showtimeId === id) state.bookings.delete(ref);
    state.showtimes.delete(id);
    return { ok: true };
  },
  async createFilm(input) {
    if (state.films.some((f) => f.slug === input.slug)) return { ok: false, error: "A film with that name already exists." };
    state.films.push({ ...input, id: `film-${crypto.randomUUID()}` });
    return { ok: true };
  },
  async setFilmStatus(id, status) {
    const f = state.films.find((x) => x.id === id);
    if (f) f.status = status;
  },
  async getFilmById(id) {
    return state.films.find((f) => f.id === id) ?? null;
  },
  async updateFilm(id, fields) {
    const f = state.films.find((x) => x.id === id);
    if (f) Object.assign(f, fields);
  },
  async searchBookings(query) {
    ensureShowtimes();
    expireHolds();
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return [...state.bookings.values()]
      .filter((b) => b.source === "online" || b.ref.toLowerCase().includes(q))
      .filter((b) =>
        b.ref.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerEmail.toLowerCase().includes(q) ||
        (digits.length >= 4 && b.customerPhone.replace(/\D/g, "").includes(digits)),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50)
      .map(withShow);
  },
  async listBookingsForPeriod(fromIso, toIso) {
    ensureShowtimes();
    const from = Date.parse(fromIso);
    const to = Date.parse(toIso);
    return [...state.bookings.values()]
      .filter((b) => b.status === "paid" || b.status === "refunded")
      .filter((b) => {
        const st = state.showtimes.get(b.showtimeId);
        const t = st ? Date.parse(st.startsAt) : NaN;
        return t >= from && t < to;
      })
      .map(withShow)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },
  async markRefunded(ref, refundRef) {
    const b = state.bookings.get(ref);
    if (!b || b.status !== "paid") return null;
    b.status = "refunded";
    b.refundedAt = new Date().toISOString();
    b.paymentRef = b.paymentRef ? `${b.paymentRef} / ${refundRef}` : refundRef;
    return b;
  },
  async claimTicketEmail(ref) {
    if (state.emailed.has(ref)) return false;
    state.emailed.add(ref);
    return true;
  },
};

function withShow(b: Booking): BookingWithShow {
  const st = state.showtimes.get(b.showtimeId);
  const film = st ? state.films.find((f) => f.id === st.filmId) : undefined;
  const screen = st ? state.screens.find((x) => x.id === st.screenId) : undefined;
  return { ...b, filmTitle: film?.title ?? "Unknown film", startsAt: st?.startsAt ?? b.createdAt, screenName: screen?.name ?? "" };
}
