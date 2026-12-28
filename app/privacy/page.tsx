import LegalPage from "@/components/LegalPage";
import { VENUE } from "@/components/SiteChrome";

export const metadata = { title: "Privacy policy — Grand Cinemas Lekki" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="[date]">
      <p>
        This policy explains what personal information Grand Cinemas collects when you book tickets on this website, why we
        collect it, and your rights over it under the Nigeria Data Protection Act 2023.
      </p>

      <h2>Who we are</h2>
      <p>
        Grand Cinemas, {VENUE.address}. For anything about your data, contact us at [privacy email] or {VENUE.phones[0]}.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name, email address and phone number, which you give us when you book.</li>
        <li>Your booking: the film, showing, seats, amount paid, booking reference and when your ticket was scanned at the door.</li>
        <li>A payment reference from Flutterwave. We never see or store your card or bank details: you enter them on Flutterwave&apos;s secure payment page.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To issue your ticket and check it at the door.</li>
        <li>To contact you about your booking, for example if a showing changes or is cancelled.</li>
        <li>To process refunds and answer questions about a booking.</li>
        <li>To keep the financial records the law requires.</li>
      </ul>
      <p>We don&apos;t send you marketing unless you have agreed to receive it, and we don&apos;t sell your information.</p>

      <h2>Who we share it with</h2>
      <p>Only the companies that run the booking service for us:</p>
      <ul>
        <li>Flutterwave, to take your payment and process refunds.</li>
        <li>Our website and database hosts, which store booking records.</li>
        <li>Our email provider, which sends your ticket.</li>
      </ul>
      <p>[Grand Cinemas to confirm the providers by name and where they store data, including any storage outside Nigeria.]</p>

      <h2>How long we keep it</h2>
      <p>We keep booking records for [period, for example 2 years] and financial records for as long as the law requires. After that, we delete them.</p>

      <h2>Your rights</h2>
      <p>
        You can ask us for a copy of your information, ask us to correct it, or ask us to delete it where we don&apos;t need to keep it
        by law. Contact us using the details above. If you&apos;re unhappy with how we handled your request, you can complain to the
        Nigeria Data Protection Commission.
      </p>

      <h2>Cookies</h2>
      <p>The booking pages don&apos;t use advertising or tracking cookies. Staff sign-in uses one cookie to keep staff signed in.</p>
    </LegalPage>
  );
}
