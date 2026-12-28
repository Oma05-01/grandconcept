import "server-only";

export const flutterwaveConfigured = Boolean(process.env.NEXT_PUBLIC_FLW_PUBLIC_KEY && process.env.FLW_SECRET_KEY);

interface FlwTransaction {
  id: number;
  tx_ref: string;
  status: string;
  amount: number;
  currency: string;
}

/** Ask Flutterwave directly whether a transaction succeeded. Never trust the browser's word for it. */
export async function verifyTransaction(transactionId: string | number): Promise<FlwTransaction | null> {
  const res = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(String(transactionId))}/verify`, {
    headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.status === "success" ? (json.data as FlwTransaction) : null;
}

/** True if the transaction is a successful NGN payment for this booking, for at least the amount due. */
export function paymentMatches(tx: FlwTransaction | null, ref: string, amount: number): boolean {
  return !!tx && tx.status === "successful" && tx.tx_ref === ref && tx.currency === "NGN" && tx.amount >= amount;
}

/**
 * Ask Flutterwave to refund a transaction in full. Refunds come out of the
 * merchant's Flutterwave balance and can take several working days to reach the customer.
 */
export async function refundTransaction(transactionId: string, comment: string): Promise<{ ok: true; refundId: string } | { ok: false; error: string }> {
  const res = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/refund`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ comments: comment.slice(0, 120) }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (res.ok && json?.status === "success" && json.data) return { ok: true, refundId: String(json.data.id ?? json.data.flw_ref ?? "") };
  return { ok: false, error: json?.message || `Flutterwave returned ${res.status}` };
}
