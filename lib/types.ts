export type FilmStatus = "now_showing" | "coming_soon";

export interface Film {
  id: string;
  slug: string;
  title: string;
  genre: string;
  synopsis: string;
  rating: string; // e.g. 12A, 15
  runtimeMins: number;
  posterUrl: string | null;
  trailerUrl: string | null;
  status: FilmStatus;
  releaseDate: string | null; // YYYY-MM-DD
}

export interface Screen {
  id: string;
  name: string;
  rows: string[]; // e.g. ["A","B",...]
  seatsPerRow: number;
  aisleAfter: number[]; // seat numbers after which there is an aisle
}

export interface Showtime {
  id: string;
  filmId: string;
  screenId: string;
  startsAt: string; // ISO timestamp
  price: number; // naira
}

export type BookingStatus = "held" | "paid" | "expired" | "cancelled" | "refunded";
export type BookingSource = "online" | "box_office";

export interface Booking {
  id: string;
  ref: string;
  showtimeId: string;
  seats: string[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number; // naira, total charged including any booking fee
  fee: number; // naira, booking fee included in amount
  status: BookingStatus;
  source: BookingSource;
  expiresAt: string;
  paymentRef: string | null;
  checkedInAt: string | null;
  refundedAt: string | null;
  createdAt: string;
}

/** A booking with enough about its showing to list it on its own. */
export interface BookingWithShow extends Booking {
  filmTitle: string;
  startsAt: string;
  screenName: string;
}

export interface ShowtimeWithFilm extends Showtime {
  film: Film;
  screen: Screen;
}

export interface HoldInput {
  showtimeId: string;
  seats: string[];
  fee: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export type HoldResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string; takenSeats?: string[] };

export interface Store {
  listFilms(status?: FilmStatus): Promise<Film[]>;
  getFilmBySlug(slug: string): Promise<Film | null>;
  /** Showtimes whose start falls between from (inclusive) and to (exclusive). */
  listShowtimes(fromIso: string, toIso: string, filmId?: string): Promise<Showtime[]>;
  getShowtime(id: string): Promise<ShowtimeWithFilm | null>;
  /** Seats that are paid or held by an unexpired booking. */
  getTakenSeats(showtimeId: string): Promise<string[]>;
  holdSeats(input: HoldInput): Promise<HoldResult>;
  getBookingByRef(ref: string): Promise<Booking | null>;
  markPaid(ref: string, paymentRef: string): Promise<Booking | null>;

  // ---- staff ----
  listScreens(): Promise<Screen[]>;
  listShowtimeStats(fromIso: string, toIso: string): Promise<ShowtimeStats[]>;
  listBookingsForShowtime(showtimeId: string): Promise<Booking[]>;
  sellAtBoxOffice(showtimeId: string, seats: string[]): Promise<HoldResult>;
  /** Marks a paid booking as admitted. Returns the booking as it was before, so callers can tell first use from reuse. */
  checkIn(ref: string): Promise<{ booking: Booking | null; admitted: boolean }>;
  createShowtime(input: { filmId: string; screenId: string; startsAt: string; price: number }): Promise<Showtime>;
  /** Deletes a showtime only if nobody has bought or held a seat for it. */
  deleteShowtime(id: string): Promise<{ ok: boolean; error?: string }>;
  createFilm(input: Omit<Film, "id">): Promise<{ ok: boolean; error?: string }>;
  setFilmStatus(id: string, status: FilmStatus): Promise<void>;
  getFilmById(id: string): Promise<Film | null>;
  updateFilm(id: string, fields: Omit<Film, "id" | "slug">): Promise<void>;
  /** Search recent bookings by reference, name, email or phone. */
  searchBookings(query: string): Promise<BookingWithShow[]>;
  /** Paid and refunded bookings for showings that start in [from, to). */
  listBookingsForPeriod(fromIso: string, toIso: string): Promise<BookingWithShow[]>;
  /** Marks a paid booking refunded and frees its seats. Returns null if it wasn't paid. */
  markRefunded(ref: string, refundRef: string): Promise<Booking | null>;
  /** Returns true once per booking: the caller that gets true sends the ticket email. */
  claimTicketEmail(ref: string): Promise<boolean>;
}

export interface ShowtimeStats extends ShowtimeWithFilm {
  capacity: number;
  soldOnline: number;
  soldBoxOffice: number;
  held: number;
  checkedIn: number; // seats on admitted tickets
}

export type CheckinResult = {
  result: "admitted" | "already_used" | "wrong_time" | "invalid";
  message: string;
  ticket?: { ref: string; film: string; when: string; screen: string; seats: string[]; name: string; checkedInAt: string | null };
};
