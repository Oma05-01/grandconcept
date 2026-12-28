import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { VENUE } from "@/components/SiteChrome";

export const metadata = { title: "Ticket terms — Grand Cinemas Lekki" };

export default function Terms() {
  return (
    <LegalPage title="Ticket terms" updated="[date]">
      <p>These terms apply when you buy tickets for Grand Cinemas, Lekki on this website.</p>

      <h2>Booking and paying</h2>
      <ul>
        <li>Prices are shown in naira and include free popcorn for each ticket. Any booking fee is shown before you pay.</li>
        <li>When you choose seats, we hold them for 10 minutes while you pay. If you don&apos;t pay in time, they&apos;re released to other customers.</li>
        <li>Your booking is confirmed only when payment succeeds and your ticket with its QR code appears.</li>
      </ul>

      <h2>At the cinema</h2>
      <ul>
        <li>Show your QR code at the door, on your phone or printed. Each ticket can be scanned once.</li>
        <li>Your ticket is for the film, showing and seats printed on it.</li>
        <li>Films are age-rated. Staff may ask for ID [Grand Cinemas to confirm their age policy].</li>
        <li>[Grand Cinemas to confirm their policy on late arrival.]</li>
      </ul>

      <h2>Refunds and changes</h2>
      <ul>
        <li>If we cancel a showing, you get a full refund to the card or account you paid with.</li>
        <li>[Grand Cinemas to decide: whether customers can cancel or change a booking themselves, up to when, and whether the booking fee is refunded.]</li>
        <li>Card refunds can take several working days to reach your account, depending on your bank.</li>
      </ul>

      <h2>Your information</h2>
      <p>
        How we use your details is explained in our <Link href="/privacy" className="font-medium text-magenta hover:underline">privacy policy</Link>.
      </p>

      <h2>Contact</h2>
      <p>For help with a booking, call {VENUE.phones.join(" or ")} ({VENUE.hours.toLowerCase()}) and give your booking reference.</p>
    </LegalPage>
  );
}
