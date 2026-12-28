import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CheckoutClient from "@/components/CheckoutClient";
import { Poster } from "@/components/Showtimes";
import { Header } from "@/components/SiteChrome";
import { flutterwaveConfigured } from "@/lib/flutterwave";
import { formatDayLong, formatTime, naira } from "@/lib/format";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pay for your tickets — Grand Cinemas Lekki" };

export default async function CheckoutPage({ params }: PageProps<"/checkout/[ref]">) {
  const { ref } = await params;
  const booking = await store.getBookingByRef(ref);
  if (!booking) notFound();
  if (booking.status === "paid") redirect(`/ticket/${booking.ref}`);
  const st = await store.getShowtime(booking.showtimeId);
  if (!st) notFound();
  const seats = [...booking.seats].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  return (
    <div className="hall flex min-h-dvh flex-col bg-hall text-white">
      <Header dark />
      <main className="mx-auto w-full max-w-lg flex-1 px-5 pb-16">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Pay for your tickets</h1>

        <div className="mt-6 rounded-xl bg-hall-2 p-5">
          <div className="flex gap-4">
            <Poster src={st.film.posterUrl} title={st.film.title} className="aspect-[27/34] w-16 shrink-0 rounded" />
            <div className="min-w-0">
              <p className="font-display text-2xl font-extrabold leading-tight">{st.film.title}</p>
              <p className="mt-1 text-sm text-white/70">{formatDayLong(st.startsAt)}, {formatTime(st.startsAt)}</p>
              <p className="text-sm text-white/70">{st.screen.name}, seats {seats.join(", ")}</p>
            </div>
          </div>
          <dl className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-white/60">{seats.length} × {naira(st.price)}</dt><dd>{naira(booking.amount - booking.fee)}</dd></div>
            {booking.fee > 0 && (
              <div className="flex justify-between"><dt className="text-white/60">Booking fee</dt><dd>{naira(booking.fee)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-white/60">Popcorn</dt><dd>Included</dd></div>
            <div className="flex justify-between pt-2 text-base"><dt>Total</dt><dd className="font-display text-3xl font-extrabold">{naira(booking.amount)}</dd></div>
          </dl>
        </div>

        {booking.status === "held" && (
          <CheckoutClient
            booking={{ ref: booking.ref, amount: booking.amount, expiresAt: booking.expiresAt, name: booking.customerName, email: booking.customerEmail, phone: booking.customerPhone }}
            description={`${st.film.title}, ${formatTime(st.startsAt)}, seats ${seats.join(", ")}`}
            flutterwavePublicKey={flutterwaveConfigured ? process.env.NEXT_PUBLIC_FLW_PUBLIC_KEY! : null}
          />
        )}
        {booking.status === "expired" && (
          <div className="mt-6 rounded-lg bg-magenta/20 p-5">
            <p>Your 10-minute seat hold ran out, so these seats have been released.</p>
            <Link href={`/book/${st.id}`} className="mt-3 inline-block rounded-md bg-magenta px-5 py-2.5 font-medium hover:bg-magenta-dark">
              Choose seats again
            </Link>
          </div>
        )}
        {booking.status === "refunded" && (
          <div className="mt-6 rounded-lg bg-white/10 p-5">
            <p>This booking was refunded. If you paid by card, the money can take a few working days to reach your account.</p>
            <Link href="/#showtimes" className="mt-3 inline-block rounded-md bg-magenta px-5 py-2.5 font-medium hover:bg-magenta-dark">See showtimes</Link>
          </div>
        )}
        {booking.status === "cancelled" && (
          <div className="mt-6 rounded-lg bg-magenta/20 p-5">
            <p>
              Your payment came through after the seat hold ran out, and another customer had already taken one of your seats.
              Call 0906 046 3326 with booking reference <strong>{booking.ref}</strong> for a refund or new seats.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
