import { sameOrigin, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  const denied = await staffGuard();
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const showtimeId = String(body.showtimeId ?? "");
  const seats: string[] = Array.isArray(body.seats) ? [...new Set<string>(body.seats.map(String))] : [];
  if (!seats.length || seats.length > 40) return Response.json({ error: "Choose between 1 and 40 seats." }, { status: 400 });

  const st = await store.getShowtime(showtimeId);
  if (!st) return Response.json({ error: "Showing not found." }, { status: 404 });
  const valid = new Set(st.screen.rows.flatMap((r) => Array.from({ length: st.screen.seatsPerRow }, (_, i) => `${r}${i + 1}`)));
  if (seats.some((s) => !valid.has(s))) return Response.json({ error: "One of those seats doesn't exist." }, { status: 400 });

  const result = await store.sellAtBoxOffice(showtimeId, seats);
  if (!result.ok) return Response.json({ error: result.error, takenSeats: result.takenSeats }, { status: 409 });
  return Response.json({ ref: result.booking.ref });
}
