/** Booking fee settings. Both default to 0 (no fee). */
export interface FeeSettings {
  percent: number; // e.g. 2.2 means 2.2% of the ticket total
  flat: number; // naira added once per booking
}

/** Reads the fee from environment variables. Call on the server only. */
export function feeSettings(): FeeSettings {
  const percent = Number(process.env.BOOKING_FEE_PERCENT ?? 0);
  const flat = Number(process.env.BOOKING_FEE_FLAT ?? 0);
  return {
    percent: Number.isFinite(percent) && percent > 0 ? Math.min(percent, 20) : 0,
    flat: Number.isFinite(flat) && flat > 0 ? Math.round(flat) : 0,
  };
}

/** The booking fee for a ticket total, rounded up to the nearest ₦10. */
export function calcFee(subtotal: number, s: FeeSettings): number {
  const raw = (subtotal * s.percent) / 100 + s.flat;
  return raw > 0 ? Math.ceil(raw / 10) * 10 : 0;
}
