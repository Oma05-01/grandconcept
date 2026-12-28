import { after } from "next/server";
import { sendTicketEmailOnce } from "@/lib/email";
import { flutterwaveConfigured, paymentMatches, verifyTransaction } from "@/lib/flutterwave";
import { store } from "@/lib/store";

/** Called by the checkout page after Flutterwave's popup reports a payment. */
export async function POST(req: Request) {
  if (!flutterwaveConfigured) return Response.json({ error: "Payments aren't configured." }, { status: 400 });
  const { ref, transactionId } = await req.json().catch(() => ({}));
  if (!ref || !transactionId) return Response.json({ error: "Missing payment details." }, { status: 400 });

  const booking = await store.getBookingByRef(String(ref));
  if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status === "paid") return Response.json({ status: "paid" });

  const tx = await verifyTransaction(transactionId);
  if (!paymentMatches(tx, booking.ref, booking.amount)) {
    return Response.json({ error: "We couldn't confirm this payment with Flutterwave." }, { status: 402 });
  }
  const updated = await store.markPaid(booking.ref, `FLW-${tx!.id}`);
  if (updated?.status === "paid") after(() => sendTicketEmailOnce(updated));
  return Response.json({ status: updated?.status ?? "unknown" });
}
