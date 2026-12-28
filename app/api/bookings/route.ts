import { calcFee, feeSettings } from "@/lib/fees";
import { MAX_SEATS } from "@/lib/format";
import { store } from "@/lib/store";

/** Hold seats for a showtime. Returns the booking reference to pay for. */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const showtimeId = String(body.showtimeId ?? "");
  const seats = Array.isArray(body.seats) ? [...new Set(body.seats.map(String))] : [];
  const customerName = String(body.customerName ?? "").trim().slice(0, 80);
  const customerEmail = String(body.customerEmail ?? "").trim().toLowerCase().slice(0, 120);
  const customerPhone = String(body.customerPhone ?? "").replace(/[^\d+]/g, "").slice(0, 15);

  if (!customerName) return Response.json({ error: "Enter your name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  if (customerPhone.replace("+", "").length < 10) return Response.json({ error: "Enter a valid phone number." }, { status: 400 });
  if (!seats.length || seats.length > MAX_SEATS) return Response.json({ error: `Choose between 1 and ${MAX_SEATS} seats.` }, { status: 400 });

  const st = await store.getShowtime(showtimeId);
  if (!st) return Response.json({ error: "Showtime not found." }, { status: 404 });
  const valid = new Set(st.screen.rows.flatMap((r) => Array.from({ length: st.screen.seatsPerRow }, (_, i) => `${r}${i + 1}`)));
  if (seats.some((s) => !valid.has(s))) return Response.json({ error: "One of those seats doesn't exist." }, { status: 400 });

  const fee = calcFee(st.price * seats.length, feeSettings());
  const result = await store.holdSeats({ showtimeId, seats, fee, customerName, customerEmail, customerPhone });
  if (!result.ok) return Response.json({ error: result.error, takenSeats: result.takenSeats }, { status: 409 });
  return Response.json({ ref: result.booking.ref, expiresAt: result.booking.expiresAt });
}
