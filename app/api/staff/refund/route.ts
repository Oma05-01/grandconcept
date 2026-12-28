import { flutterwaveConfigured, refundTransaction } from "@/lib/flutterwave";
import { sameOrigin, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

/**
 * Refund an online booking (through Flutterwave) or cancel a box-office sale.
 * Either way the seats go back on sale.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  const denied = await staffGuard();
  if (denied) return denied;

  const { ref, reason } = await req.json().catch(() => ({}));
  const booking = ref ? await store.getBookingByRef(String(ref)) : null;
  if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status !== "paid") return Response.json({ error: "Only paid bookings can be refunded." }, { status: 409 });

  const note = String(reason ?? "").trim() || "Refunded by Grand Cinemas staff";
  let refundRef: string;

  if (booking.source === "box_office") {
    refundRef = "BOX-OFFICE-CANCELLED";
  } else if (booking.paymentRef?.startsWith("FLW-") && flutterwaveConfigured) {
    const r = await refundTransaction(booking.paymentRef.slice(4), `${booking.ref}: ${note}`);
    if (!r.ok) return Response.json({ error: `Flutterwave didn't accept the refund: ${r.error}` }, { status: 502 });
    refundRef = `FLW-REFUND-${r.refundId}`;
  } else {
    // Demo payments (no Flutterwave keys) have nothing to send back.
    refundRef = "DEMO-REFUND";
  }

  const updated = await store.markRefunded(booking.ref, refundRef);
  if (!updated) return Response.json({ error: "This booking changed while refunding. Reload and check it." }, { status: 409 });
  return Response.json({ status: "refunded", source: booking.source, amount: booking.amount });
}
