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

export type BookingStatus = "held" | "paid" | "expired" | "cancelled";

export interface Booking {
  id: string;
  ref: string;
  showtimeId: string;
  seats: string[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number; // naira
  status: BookingStatus;
  expiresAt: string;
  paymentRef: string | null;
  checkedInAt: string | null;
  createdAt: string;
}

export interface ShowtimeWithFilm extends Showtime {
  film: Film;
  screen: Screen;
}

export interface HoldInput {
  showtimeId: string;
  seats: string[];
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
}
