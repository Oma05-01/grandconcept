import { formatTime, lagosDate } from "@/lib/format";
import { readRange } from "@/lib/reports";
import { staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

/** Every paid or refunded booking in the date range, as a CSV file for Excel or Google Sheets. */
export async function GET(req: Request) {
  const denied = await staffGuard();
  if (denied) return denied;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const range = readRange(sp);
  const rows = await store.listBookingsForPeriod(range.fromIso, range.toIso);

  // Quote every cell, and stop spreadsheet apps treating text as a formula.
  const cell = (v: string | number | null) => {
    let s = v === null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = [
    "Showing date", "Showing time", "Film", "Screen", "Reference", "Sold", "Status", "Seats", "Seat numbers",
    "Ticket amount (NGN)", "Booking fee (NGN)", "Total paid (NGN)", "Payment reference", "Admitted at", "Customer name", "Phone", "Email",
  ];
  const lines = rows.map((b) =>
    [
      lagosDate(new Date(b.startsAt)), formatTime(b.startsAt), b.filmTitle, b.screenName, b.ref,
      b.source === "box_office" ? "Box office" : "Online", b.status === "refunded" ? "Refunded" : "Paid",
      b.seats.length, [...b.seats].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).join(" "),
      b.amount - b.fee, b.fee, b.amount, b.paymentRef, b.checkedInAt ? formatTime(b.checkedInAt) : "",
      b.source === "box_office" ? "" : b.customerName, b.source === "box_office" ? "" : b.customerPhone, b.source === "box_office" ? "" : b.customerEmail,
    ].map(cell).join(","),
  );
  const csv = "\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="grand-cinemas-sales-${range.from}-to-${range.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
