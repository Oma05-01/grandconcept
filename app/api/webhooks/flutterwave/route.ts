import { after } from "next/server";
import { sendTicketEmailOnce } from "@/lib/email";
import { paymentMatches, verifyTransaction } from "@/lib/flutterwave";
import { store } from "@/lib/store";

/**
 * Flutterwave calls this when a payment completes, even if the customer closed
 * the page before returning. Set the URL and secret hash in your Flutterwave
 * dashboard (Settings > Webhooks) and put the same hash in FLW_SECRET_HASH.
 */
export async function POST(req: Request) {
  const hash = process.env.FLW_SECRET_HASH;
  if (!hash || req.headers.get("verif-hash") !== hash) return new Response("Unauthorized", { status: 401 });

  const payload = await req.json().catch(() => null);
  const data = payload?.data;
  if (payload?.event !== "charge.completed" || !data?.id || !data?.tx_ref) return new Response("Ignored", { status: 200 });

  const booking = await store.getBookingByRef(String(data.tx_ref));
  if (!booking || booking.status === "paid") return new Response("OK", { status: 200 });

  // Re-check with Flutterwave rather than trusting the webhook body.
  const tx = await verifyTransaction(data.id);
  if (paymentMatches(tx, booking.ref, booking.amount)) {
    const updated = await store.markPaid(booking.ref, `FLW-${tx!.id}`);
    if (updated?.status === "paid") after(() => sendTicketEmailOnce(updated));
  }
  return new Response("OK", { status: 200 });
}
