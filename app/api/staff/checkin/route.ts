import { formatDayLong, formatTime } from "@/lib/format";
import { sameOrigin, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";
import { readTicketPayload } from "@/lib/ticket";
import type { CheckinResult } from "@/lib/types";

const reply = (r: CheckinResult) => Response.json(r);

/** Doors open up to 3 hours before a showing and close 30 minutes after it ends. */
const EARLY_MS = 3 * 3600_000;
const LATE_AFTER_END_MS = 30 * 60_000;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  const denied = await staffGuard();
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const code = String(body.code ?? "").trim();
  const force = body.force === true;

  // A scanned QR carries a signature; a reference typed by staff doesn't need one.
  let ref: string | null;
  if (code.startsWith("GC1:")) {
    ref = readTicketPayload(code);
    if (!ref) return reply({ result: "invalid", message: "This QR code isn't a genuine Grand Cinemas ticket. Ask for the booking reference and check it by hand." });
  } else {
    ref = code.toUpperCase().replace(/\s/g, "");
    if (!/^(GC|BO)-[A-Z0-9]{6}$/.test(ref)) {
      return reply({ result: "invalid", message: "That isn't a Grand Cinemas ticket. References look like GC-7K2M9Q." });
    }
  }

  const booking = await store.getBookingByRef(ref);
  if (!booking) return reply({ result: "invalid", message: `No ticket found with reference ${ref}.` });
  const st = await store.getShowtime(booking.showtimeId);
  if (!st) return reply({ result: "invalid", message: `The showing for ${ref} no longer exists.` });

  const ticket = {
    ref: booking.ref,
    film: st.film.title,
    when: `${formatDayLong(st.startsAt)}, ${formatTime(st.startsAt)}`,
    screen: st.screen.name,
    seats: [...booking.seats].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    name: booking.source === "box_office" ? "Box office sale" : booking.customerName,
    checkedInAt: booking.checkedInAt,
  };

  if (booking.status !== "paid") {
    const why = booking.status === "cancelled" ? "was cancelled (refund due)" : "hasn't been paid for";
    return reply({ result: "invalid", message: `This booking ${why}. Don't admit.`, ticket });
  }
  if (booking.checkedInAt) {
    return reply({ result: "already_used", message: `Already scanned at ${formatTime(booking.checkedInAt)}.`, ticket });
  }

  const start = Date.parse(st.startsAt);
  const end = start + Math.max(st.film.runtimeMins, 180) * 60_000;
  const now = Date.now();
  if (!force && (now < start - EARLY_MS || now > end + LATE_AFTER_END_MS)) {
    const message = now < start ? "This ticket is for a later showing." : "This showing has already ended.";
    return reply({ result: "wrong_time", message, ticket });
  }

  const { booking: after, admitted } = await store.checkIn(booking.ref);
  if (!admitted) {
    // Someone else scanned it a moment ago.
    return reply({ result: "already_used", message: `Already scanned at ${after?.checkedInAt ? formatTime(after.checkedInAt) : "an earlier time"}.`, ticket });
  }
  const n = booking.seats.length;
  return reply({ result: "admitted", message: `Admit ${n} ${n === 1 ? "person" : "people"}.`, ticket: { ...ticket, checkedInAt: after?.checkedInAt ?? null } });
}
