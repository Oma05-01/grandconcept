import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";

const secret = () => process.env.TICKET_SECRET || "dev-only-ticket-secret-change-me";

function sign(ref: string): string {
  return createHmac("sha256", secret()).update(ref).digest("base64url").slice(0, 12);
}

/** What the QR code holds: the booking ref plus a signature, so a ticket can't be made up. */
export function ticketPayload(ref: string): string {
  return `GC1:${ref}:${sign(ref)}`;
}

/** Returns the booking ref if the scanned payload is genuine. */
export function readTicketPayload(payload: string): string | null {
  const [v, ref, sig] = payload.trim().split(":");
  if (v !== "GC1" || !ref || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(ref));
  return a.length === b.length && timingSafeEqual(a, b) ? ref : null;
}

export async function ticketQrSvg(ref: string): Promise<string> {
  return QRCode.toString(ticketPayload(ref), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1d1426", light: "#ffffff" } });
}
