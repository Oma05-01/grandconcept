import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HOLD_MINUTES, makeRef } from "../format";
import type { Booking, BookingWithShow, Film, HoldResult, Screen, Showtime, ShowtimeStats, Store } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    // Accept the Data API link too (…supabase.co/rest/v1/): the client wants just the project URL.
    const url = process.env.SUPABASE_URL!.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
    client = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(), {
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
  customerPhone: r.customer_phone, amount: r.amount, fee: r.fee ?? 0, status: r.status, source: r.source ?? "online", expiresAt: r.expires_at, paymentRef: r.payment_ref,
  checkedInAt: r.checked_in_at, refundedAt: r.refunded_at ?? null, createdAt: r.created_at,
});
const toBookingWithShow = (r: any): BookingWithShow => ({
  ...toBooking(r),
  filmTitle: r.showtimes?.films?.title ?? "Unknown film",
  startsAt: r.showtimes?.starts_at ?? r.created_at,
  screenName: r.showtimes?.screens?.name ?? "",
});

function check(res: { data: any; error: any }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data ?? null;
}
const rowsOf = (res: { data: any; error: any }): any[] => check(res) ?? [];

function seatResult(data: any, error: any): HoldResult {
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
}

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
    const fee = Math.max(0, Math.round(input.fee));
    const { data, error } = await db().rpc("hold_seats", {
      p_showtime_id: input.showtimeId,
      p_seats: input.seats,
      p_ref: makeRef(),
      p_name: input.customerName,
      p_email: input.customerEmail,
      p_phone: input.customerPhone,
      p_hold_minutes: HOLD_MINUTES,
      // Only sent when a fee is set, so bookings keep working on a database without 003_refunds_fees_email.sql.
      ...(fee > 0 ? { p_fee: fee } : {}),
    });
    return seatResult(data, error);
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

  // ---- staff ----
  async listScreens() {
    return rowsOf(await db().from("screens").select("*").order("name")).map(toScreen);
  },
  async listShowtimeStats(fromIso, toIso) {
    const sts = rowsOf(
      await db().from("showtimes").select("*, films(*), screens(*)").gte("starts_at", fromIso).lt("starts_at", toIso).order("starts_at"),
    );
    if (!sts.length) return [];
    const bookings = rowsOf(
      await db()
        .from("bookings")
        .select("showtime_id, seats, status, source, expires_at, checked_in_at")
        .in("showtime_id", sts.map((r) => r.id))
        .in("status", ["paid", "held"]),
    );
    const now = Date.now();
    return sts.map((r): ShowtimeStats => {
      const screen = toScreen(r.screens);
      const stats = { capacity: screen.rows.length * screen.seatsPerRow, soldOnline: 0, soldBoxOffice: 0, held: 0, checkedIn: 0 };
      for (const b of bookings) {
        if (b.showtime_id !== r.id) continue;
        const n = b.seats.length;
        if (b.status === "held") {
          if (Date.parse(b.expires_at) > now) stats.held += n;
          continue;
        }
        if (b.source === "box_office") stats.soldBoxOffice += n;
        else stats.soldOnline += n;
        if (b.checked_in_at) stats.checkedIn += n;
      }
      return { ...toShowtime(r), film: toFilm(r.films), screen, ...stats };
    });
  },
  async listBookingsForShowtime(showtimeId) {
    if (!isUuid(showtimeId)) return [];
    const now = Date.now();
    return rowsOf(await db().from("bookings").select("*").eq("showtime_id", showtimeId).order("created_at", { ascending: false }))
      .map(toBooking)
      .map((b) => (b.status === "held" && Date.parse(b.expiresAt) < now ? { ...b, status: "expired" as const } : b));
  },
  async sellAtBoxOffice(showtimeId, seats) {
    const { data, error } = await db().rpc("sell_box_office", {
      p_showtime_id: showtimeId,
      p_seats: seats,
      p_ref: `BO-${makeRef().slice(3)}`,
    });
    return seatResult(data, error);
  },
  async checkIn(ref) {
    // One UPDATE with conditions, so two scanners can't both admit the same ticket.
    const { data, error } = await db()
      .from("bookings")
      .update({ checked_in_at: new Date().toISOString() })
      .eq("ref", ref)
      .eq("status", "paid")
      .is("checked_in_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return { booking: toBooking(data), admitted: true };
    return { booking: await this.getBookingByRef(ref), admitted: false };
  },
  async createShowtime({ filmId, screenId, startsAt, price }) {
    const r = check(
      await db().from("showtimes").insert({ film_id: filmId, screen_id: screenId, starts_at: startsAt, price }).select("*").single(),
    );
    return toShowtime(r);
  },
  async deleteShowtime(id) {
    if (!isUuid(id)) return { ok: false, error: "Showtime not found." };
    const { count, error } = await db()
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("showtime_id", id)
      .in("status", ["paid", "held"]);
    if (error) throw new Error(error.message);
    if (count) return { ok: false, error: "Tickets have been sold for this showing, so it can't be deleted." };
    check(await db().from("showtimes").delete().eq("id", id));
    return { ok: true };
  },
  async createFilm(f) {
    const { error } = await db().from("films").insert({
      slug: f.slug, title: f.title, genre: f.genre, synopsis: f.synopsis, rating: f.rating, runtime_mins: f.runtimeMins,
      poster_url: f.posterUrl, trailer_url: f.trailerUrl, status: f.status, release_date: f.releaseDate,
    });
    if (error?.code === "23505") return { ok: false, error: "A film with that name already exists." };
    if (error) throw new Error(error.message);
    return { ok: true };
  },
  async setFilmStatus(id, status) {
    if (!isUuid(id)) return;
    check(await db().from("films").update({ status }).eq("id", id));
  },
  async getFilmById(id) {
    if (!isUuid(id)) return null;
    const r = check(await db().from("films").select("*").eq("id", id).maybeSingle());
    return r ? toFilm(r) : null;
  },
  async updateFilm(id, f) {
    if (!isUuid(id)) return;
    check(
      await db().from("films").update({
        title: f.title, genre: f.genre, synopsis: f.synopsis, rating: f.rating, runtime_mins: f.runtimeMins,
        poster_url: f.posterUrl, trailer_url: f.trailerUrl, status: f.status, release_date: f.releaseDate,
      }).eq("id", id),
    );
  },
  async searchBookings(query) {
    // Strip characters that have meaning in PostgREST filters.
    const q = query.trim().replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
    if (q.length < 2) return [];
    const like = `%${q}%`;
    const digits = q.replace(/\D/g, "");
    const ors = [`ref.ilike.${like}`, `customer_name.ilike.${like}`, `customer_email.ilike.${like}`];
    if (digits.length >= 4) ors.push(`customer_phone.ilike.%${digits}%`);
    const rows = rowsOf(
      await db()
        .from("bookings")
        .select("*, showtimes(starts_at, films(title), screens(name))")
        .or(ors.join(","))
        .in("status", ["paid", "held", "cancelled", "refunded"])
        .order("created_at", { ascending: false })
        .limit(50),
    );
    return rows.map(toBookingWithShow);
  },
  async listBookingsForPeriod(fromIso, toIso) {
    const out: BookingWithShow[] = [];
    for (let page = 0; page < 20; page++) {
      const rows = rowsOf(
        await db()
          .from("bookings")
          .select("*, showtimes!inner(starts_at, films(title), screens(name))")
          .gte("showtimes.starts_at", fromIso)
          .lt("showtimes.starts_at", toIso)
          .in("status", ["paid", "refunded"])
          .order("created_at")
          .range(page * 1000, page * 1000 + 999),
      );
      out.push(...rows.map(toBookingWithShow));
      if (rows.length < 1000) break;
    }
    return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },
  async markRefunded(ref, refundRef) {
    const { data, error } = await db().rpc("refund_booking", { p_ref: ref, p_refund_ref: refundRef });
    if (error) throw new Error(error.message);
    return data && data.id ? toBooking(data) : null;
  },
  async claimTicketEmail(ref) {
    const { data, error } = await db()
      .from("bookings")
      .update({ email_sent_at: new Date().toISOString() })
      .eq("ref", ref)
      .is("email_sent_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return !!data;
  },
};
