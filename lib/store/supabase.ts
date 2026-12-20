import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HOLD_MINUTES, makeRef } from "../format";
import type { Booking, Film, Screen, Showtime, Store } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });
  }
  return client;
}

const toFilm = (r: any): Film => ({
  id: r.id, slug: r.slug, title: r.title, genre: r.genre, synopsis: r.synopsis, rating: r.rating,
  runtimeMins: r.runtime_mins, posterUrl: r.poster_url, trailerUrl: r.trailer_url, status: r.status, releaseDate: r.release_date,
});
const toScreen = (r: any): Screen => ({ id: r.id, name: r.name, rows: r.rows, seatsPerRow: r.seats_per_row, aisleAfter: r.aisle_after ?? [] });
const toShowtime = (r: any): Showtime => ({ id: r.id, filmId: r.film_id, screenId: r.screen_id, startsAt: r.starts_at, price: r.price });
const toBooking = (r: any): Booking => ({
  id: r.id, ref: r.ref, showtimeId: r.showtime_id, seats: r.seats, customerName: r.customer_name, customerEmail: r.customer_email,
  customerPhone: r.customer_phone, amount: r.amount, status: r.status, expiresAt: r.expires_at, paymentRef: r.payment_ref,
  checkedInAt: r.checked_in_at, createdAt: r.created_at,
});

function check(res: { data: any; error: any }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data ?? null;
}
const rowsOf = (res: { data: any; error: any }): any[] => check(res) ?? [];

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export const supabaseStore: Store = {
  async listFilms(status) {
    let q = db().from("films").select("*").order("release_date", { ascending: true, nullsFirst: true }).order("title");
    if (status) q = q.eq("status", status);
    return rowsOf(await q).map(toFilm);
  },
  async getFilmBySlug(slug) {
    const r = check(await db().from("films").select("*").eq("slug", slug).maybeSingle());
    return r ? toFilm(r) : null;
  },
  async listShowtimes(fromIso, toIso, filmId) {
    let q = db().from("showtimes").select("*").gte("starts_at", fromIso).lt("starts_at", toIso).order("starts_at");
    if (filmId) q = q.eq("film_id", filmId);
    return rowsOf(await q).map(toShowtime);
  },
  async getShowtime(id) {
    if (!isUuid(id)) return null;
    const r: any = check(await db().from("showtimes").select("*, films(*), screens(*)").eq("id", id).maybeSingle());
    if (!r) return null;
    return { ...toShowtime(r), film: toFilm(r.films), screen: toScreen(r.screens) };
  },
  async getTakenSeats(showtimeId) {
    if (!isUuid(showtimeId)) return [];
    const rows = rowsOf(
      await db()
        .from("booking_seats")
        .select("seat_label, bookings!inner(status, expires_at)")
        .eq("showtime_id", showtimeId),
    );
    const now = Date.now();
    return rows
      .filter((r) => r.bookings.status === "paid" || (r.bookings.status === "held" && Date.parse(r.bookings.expires_at) > now))
      .map((r) => r.seat_label);
  },
  async holdSeats(input) {
    const { data, error } = await db().rpc("hold_seats", {
      p_showtime_id: input.showtimeId,
      p_seats: input.seats,
      p_ref: makeRef(),
      p_name: input.customerName,
      p_email: input.customerEmail,
      p_phone: input.customerPhone,
      p_hold_minutes: HOLD_MINUTES,
    });
    if (error) {
      const msg = error.message ?? "";
      if (msg.includes("SEATS_TAKEN")) {
        const list = msg.split("SEATS_TAKEN:")[1]?.trim();
        return { ok: false, error: "Some seats were just taken.", takenSeats: list ? list.split(",") : [] };
      }
      if (msg.includes("SHOWTIME_STARTED")) return { ok: false, error: "This showtime has already started." };
      if (msg.includes("SHOWTIME_NOT_FOUND")) return { ok: false, error: "Showtime not found." };
      throw new Error(msg);
    }
    return { ok: true, booking: toBooking(data) };
  },
  async getBookingByRef(ref) {
    const r = check(await db().from("bookings").select("*").eq("ref", ref).maybeSingle());
    if (!r) return null;
    const b = toBooking(r);
    if (b.status === "held" && Date.parse(b.expiresAt) < Date.now()) b.status = "expired";
    return b;
  },
  async markPaid(ref, paymentRef) {
    const { data, error } = await db().rpc("mark_booking_paid", { p_ref: ref, p_payment_ref: paymentRef });
    if (error) throw new Error(error.message);
    return data ? toBooking(data) : null;
  },
};
