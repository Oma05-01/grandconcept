import Link from "next/link";
import { Wordmark } from "./SiteChrome";

const LINKS = [
  { href: "/staff", label: "Showings" },
  { href: "/staff/checkin", label: "Check in" },
  { href: "/staff/bookings", label: "Bookings" },
  { href: "/staff/schedule", label: "Schedule" },
  { href: "/staff/films", label: "Films" },
  { href: "/staff/reports", label: "Reports" },
] as const;

export function StaffHeader({ active }: { active: (typeof LINKS)[number]["href"] }) {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <Wordmark />
          <span className="rounded bg-ink px-1.5 py-0.5 text-xs font-medium text-white">Staff</span>
        </div>
        <nav aria-label="Staff" className="-mx-2 flex items-center gap-0.5 overflow-x-auto sm:gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active === l.href ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-2.5 py-2 text-sm sm:px-3 ${
                active === l.href ? "bg-ink text-white" : "text-muted hover:bg-ink/5 hover:text-ink"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <form action="/api/staff/logout" method="post">
            <button className="whitespace-nowrap rounded-md px-2.5 py-2 text-sm text-muted hover:bg-ink/5 hover:text-ink sm:px-3">Sign out</button>
          </form>
        </nav>
      </div>
    </header>
  );
}

/** Seats sold as a stacked bar: online, box office, held. */
export function SalesBar({ capacity, online, boxOffice, held }: { capacity: number; online: number; boxOffice: number; held: number }) {
  const pct = (n: number) => `${(n / Math.max(capacity, 1)) * 100}%`;
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-line" aria-hidden>
      <span className="bg-magenta" style={{ width: pct(online) }} />
      <span className="bg-blue" style={{ width: pct(boxOffice) }} />
      <span className="bg-[#e7a83b]" style={{ width: pct(held) }} />
    </div>
  );
}

export function SalesLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-magenta" />Sold online</li>
      <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-blue" />Sold at box office</li>
      <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#e7a83b]" />Held during checkout</li>
    </ul>
  );
}
