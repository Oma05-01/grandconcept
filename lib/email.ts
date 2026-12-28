import "server-only";
import QRCode from "qrcode";
import { formatDayLong, formatTime, naira } from "./format";
import { store } from "./store";
import { ticketPayload } from "./ticket";
import type { Booking } from "./types";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Emails the ticket once, after payment. Safe to call from several places
 * (checkout, webhook): only the first caller sends. Never throws.
 */
export async function sendTicketEmailOnce(booking: Booking): Promise<void> {
  try {
    if (!emailConfigured() || booking.status !== "paid" || booking.source !== "online" || !booking.customerEmail) return;
    if (!(await store.claimTicketEmail(booking.ref))) return;
    const st = await store.getShowtime(booking.showtimeId);
    if (!st) return;

    const seats = [...booking.seats].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join(", ");
    const link = `${siteUrl()}/ticket/${booking.ref}`;
    const when = `${formatDayLong(st.startsAt)}, ${formatTime(st.startsAt)}`;
    const qrPng = await QRCode.toBuffer(ticketPayload(booking.ref), { width: 480, margin: 2, errorCorrectionLevel: "M" });

    const row = (k: string, v: string) =>
      `<tr><td style="padding:6px 0;color:#6b6276;font-size:14px;width:90px">${k}</td><td style="padding:6px 0;font-size:16px;color:#1d1426;font-weight:600">${v}</td></tr>`;
    const html = `<!doctype html><html><body style="margin:0;background:#f5f4f8;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#1d1426;padding:22px 24px;color:#ffffff">
<div style="font-size:14px;color:#e978ba">Grand Cinemas, Lekki</div>
<div style="font-size:24px;font-weight:700;margin-top:4px">${esc(st.film.title)}</div></td></tr>
<tr><td style="padding:20px 24px">
<p style="margin:0 0 14px;font-size:16px;color:#1d1426">Hi ${esc(booking.customerName.split(" ")[0] || "there")}, you're booked. Show the QR code at the door.</p>
<table role="presentation" cellpadding="0" cellspacing="0">${row("Showing", esc(when))}${row("Screen", esc(st.screen.name))}${row("Seats", esc(seats))}${row("Paid", naira(booking.amount))}${row("Reference", esc(booking.ref))}</table>
<p style="margin:22px 0 8px"><a href="${link}" style="display:inline-block;background:#b0186e;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:8px;font-weight:600">Open your ticket</a></p>
<p style="margin:8px 0 0;font-size:13px;color:#6b6276">Your QR code is also attached to this email, in case you're offline at the cinema. Every ticket includes free popcorn.</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #e2dde8;font-size:12px;color:#6b6276">Atlantic Centre, Chevron Drive, Lekki, Lagos. Questions? Call 0906 046 3326 (11am to 9pm).</td></tr>
</table></td></tr></table></body></html>`;
    const text = `You're booked: ${st.film.title}\n${when}, ${st.screen.name}\nSeats: ${seats}\nPaid: ${naira(booking.amount)}\nReference: ${booking.ref}\n\nOpen your ticket: ${link}\n\nShow the QR code at the door.`;

    const base = (process.env.RESEND_API_BASE || "https://api.resend.com").replace(/\/+$/, ""); // override only for testing
    const res = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [booking.customerEmail],
        subject: `Your tickets: ${st.film.title}, ${when}`,
        html,
        text,
        attachments: [{ filename: `ticket-${booking.ref}.png`, content: qrPng.toString("base64") }],
      }),
    });
    if (!res.ok) console.error("Ticket email failed", booking.ref, res.status, await res.text().catch(() => ""));
  } catch (e) {
    console.error("Ticket email error", booking.ref, e);
  }
}
