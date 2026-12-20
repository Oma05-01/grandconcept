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
3. New query again: paste `supabase/seed.sql`, and click Run. This adds the films, 4 screens,
   14 days of showtimes and some simulated box-office sales.
4. Copy `.env.example` to `.env.local`. From **Project Settings > API**, fill in
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
5. Restart `npm run dev`.

Showtimes in the seed only run 14 days ahead. Run the showtimes part of `seed.sql` again
to extend them until the admin page is built.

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
| `app/api/...` | Seat holds, payment verification, Flutterwave webhook |
| `lib/store` | Data layer: Supabase, or in-memory for demo mode |
| `supabase/` | Database schema and demo data |

## Next up

- Staff admin: add films and showtimes, see seats sold per showing
- Door check-in page: scan the QR code and mark the ticket used
- Email the ticket after payment
