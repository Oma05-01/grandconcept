import { after } from "next/server";
import { sendTicketEmailOnce } from "@/lib/email";
import { flutterwaveConfigured } from "@/lib/flutterwave";
import { store } from "@/lib/store";

/** Demo-only: marks a booking paid when no Flutterwave keys are set. Disabled once keys exist. */
export async function POST(req: Request) {
  if (flutterwaveConfigured) return Response.json({ error: "Not available." }, { status: 404 });
  const { ref } = await req.json().catch(() => ({}));
  const booking = ref ? await store.getBookingByRef(String(ref)) : null;
  if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status === "expired") return Response.json({ error: "Your seat hold ran out. Choose your seats again." }, { status: 410 });
  const updated = await store.markPaid(booking.ref, `DEMO-${Date.now()}`);
  if (updated?.status === "paid") after(() => sendTicketEmailOnce(updated));
  return Response.json({ status: updated?.status ?? "unknown" });
}
