# Grand Cinemas — concept rebuild

A concept redesign of grandcinemas.com.ng with online ticketing: real dates, seat
selection, 10-minute seat holds, Flutterwave checkout and a QR ticket.

Built with Next.js 16, Tailwind CSS 4, Supabase (Postgres) and Flutterwave (test mode).

## 1. Run it locally (demo mode, no accounts needed)

```powershell
cd C:\Users\user\grandconcept
npm install
npm run dev
```

Open http://localhost:3000. With no keys set, the site uses built-in demo data and
the Pay button confirms bookings without charging anything.

## 2. Connect Supabase (real database)

1. Create a free project at supabase.com.
2. Go to **SQL Editor > New query**, paste `supabase/schema.sql`, and click Run.
3. New query again: paste `supabase/002_staff.sql`, and click Run (box-office sales).
4. New query again: paste `supabase/seed.sql`, and click Run. This adds the films, 4 screens,
   14 days of showtimes and some simulated box-office sales.
5. Copy `.env.example` to `.env.local`. From **Project Settings > API**, fill in
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
7. Restart `npm run dev`.

Already set up? Just run `003_refunds_fees_email.sql` once. It's safe to run again.

Seeded showtimes run 14 days ahead. Add more from the staff Schedule page.

## 3. Turn on Flutterwave test payments

1. In the Flutterwave dashboard, switch on **Test mode** and open **Settings > API keys**.
2. Put the public key in `NEXT_PUBLIC_FLW_PUBLIC_KEY` and the secret key in `FLW_SECRET_KEY`.
3. Restart. The Pay button now opens Flutterwave's checkout. Use the test cards from
   Flutterwave's docs (developer.flutterwave.com, "Testing helpers").

Payments are always confirmed on the server with Flutterwave's verify endpoint, never on
the browser's word.

## 4. Deploy to Vercel

1. Push the folder to a new GitHub repo.
2. On vercel.com, click **Add New > Project** and import the repo.
3. Add the same variables from `.env.local` under **Environment Variables**, plus a
   `TICKET_SECRET` and a `FLW_SECRET_HASH` (any long random strings).
4. In Flutterwave, set the webhook URL to `https://<your-vercel-url>/api/webhooks/flutterwave`
   with the same secret hash. This confirms bookings even if a customer closes the page
   right after paying.

Demo mode isn't suitable for Vercel because each server instance has its own memory,
so connect Supabase before deploying.

The site is set to `noindex` and shows a "concept preview" strip on every page.

## Staff area

Go to `/staff` and sign in with `STAFF_PASSWORD` (locally: `staff-demo` if unset).

- **Showings**: each day's showings with seats sold online, at the box office, held during
  checkout, and how many people have been admitted. Open a showing to see its seat map
  and every ticket.
- **Box-office sales**: on a showing's seat map, tap free seats and record a walk-in sale.
  It uses the same seat lock as the website, so the two can never sell the same seat.
- **Check in**: scan the QR code with the phone camera, or type the booking reference.
  Green means admit; red means already used or not valid; amber means the ticket is for
  another showing (with an "Admit anyway" button). A ticket can only be admitted once,
  even with two scanners at the door.
- **Schedule**: add showings (optionally repeated for 7 or 14 days). Times that overlap another
  film on the same screen are skipped. Showings with no sales can be deleted.
- **Films**: add and edit films, and move them between Now showing and Coming soon.
- **Bookings**: find any booking by name, phone, email or reference, for customers who call or lose their ticket.
- **Refunds**: refund an online booking from its showing page or from Bookings. The money goes back through
  Flutterwave (out of the cinema's Flutterwave balance; it can take several working days to reach the customer)
  and the seats go back on sale. Box-office sales can be cancelled the same way.
- **Door list**: on any showing, "Print door list" gives a paper list of online bookings, the backup if the
  internet drops at the door.
- **Reports**: ticket sales by film and by day for any date range, with a CSV download for Excel or Google Sheets.

Phones only allow the camera on https sites, so test the scanner on the deployed Vercel
site (or on `localhost` with a laptop webcam). Typing the reference works everywhere.

The staff session lasts 12 hours. Changing `STAFF_PASSWORD` signs every device out.

## Booking fee

Set `BOOKING_FEE_PERCENT` (for example `2.2`) and/or `BOOKING_FEE_FLAT` (naira per booking). The fee shows on the seat
map total and as its own line at checkout, and is included in what Flutterwave charges. With neither set, there's no fee.

## Ticket email

1. Create a free account at resend.com and verify a domain you own (it gives you DNS records to add).
2. Set `RESEND_API_KEY` and `EMAIL_FROM` (for example `Grand Cinemas <tickets@yourdomain.com>`).

After payment, the customer gets an email with the showing, seats, a link to their ticket and the QR code attached.
It's sent once, even though both the checkout page and the Flutterwave webhook confirm the payment.

## Privacy and terms

`/privacy` and `/terms` are drafts for the cinema to review with their lawyer. Text in [brackets] needs their decision
(refund policy, data retention period, providers).

## How booking works

- Picking seats and entering contact details **holds** the seats for 10 minutes.
- The `booking_seats` table has one row per occupied seat with a unique key, so two people
  can't buy the same seat even if they press Pay at the same moment.
- Expired holds release their seats automatically.
- If a payment arrives after the hold ran out and someone else has taken a seat in the
  meantime, the booking is marked **cancelled** and the customer is asked to call for a refund.
- The QR code holds the booking reference plus a signature (`TICKET_SECRET`), so it can't be
  faked. The door check-in page will verify it.

## Project map

| Path | What it is |
| --- | --- |
| `app/page.tsx` | Homepage: date selector, showtimes, coming soon, visit us |
| `app/films/[slug]` | Film page with its own date selector |
| `app/book/[showtimeId]` | Seat map |
| `app/checkout/[ref]` | Order summary, hold countdown, payment |
| `app/ticket/[ref]` | QR ticket |
| `app/staff/...` | Staff area: showings, check-in scanner, schedule, films |
| `app/api/...` | Seat holds, payment verification, Flutterwave webhook, staff actions |
| `lib/store` | Data layer: Supabase, or in-memory for demo mode |
| `supabase/` | Database schema and demo data |

## Next up (needs the cinema's input)

- Their real screens and seat layouts
- Ticket types (children, VIP), snack combos and promo codes
- Tickets by SMS or WhatsApp
- Separate staff accounts (who sold, refunded or admitted what), instead of one shared password
