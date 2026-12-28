import Link from "next/link";

const CONCEPT_NOTE =
  process.env.NEXT_PUBLIC_CONCEPT_NOTE ?? "Concept preview — not the official Grand Cinemas website. Payments are in test mode.";

export const VENUE = {
  name: "Grand Cinemas",
  address: "Atlantic Centre, Chevron Drive, Lekki, Lagos",
  phones: ["0906 046 3326", "0818 831 9081"],
  hours: "Customer service 11am – 9pm daily",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Grand+Cinemas+Atlantic+Centre+Chevron+Drive+Lekki",
};

export function ConceptBanner() {
  return <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/75">{CONCEPT_NOTE}</div>;
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-baseline gap-1.5 leading-none" aria-label="Grand Cinemas home">
      <span className={`font-display text-[1.7rem] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>Grand</span>
      <span className="font-display text-[1.7rem] font-semibold tracking-tight text-magenta">Cinemas</span>
    </Link>
  );
}

export function Header({ dark = false }: { dark?: boolean }) {
  const link = `rounded-md px-3 py-2 text-sm transition-colors ${
    dark ? "text-white/75 hover:text-white hover:bg-white/10" : "text-muted hover:text-ink hover:bg-ink/5"
  }`;
  return (
    <>
      <ConceptBanner />
      <header className={dark ? "bg-hall" : "bg-paper"}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Wordmark light={dark} />
          <nav aria-label="Main" className="flex items-center gap-1">
            <Link href="/#showtimes" className={link}>Showtimes</Link>
            <Link href="/#coming-soon" className={`${link} hidden sm:inline-block`}>Coming soon</Link>
            <Link href="/#visit" className={`${link} hidden sm:inline-block`}>Visit us</Link>
          </nav>
        </div>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm text-muted sm:grid-cols-3">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs">{VENUE.address}</p>
        </div>
        <div>
          <p className="font-medium text-ink">Need help with a booking?</p>
          <p className="mt-2">{VENUE.hours}</p>
          <p className="mt-1">
            {VENUE.phones.map((p, i) => (
              <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="hover:text-ink">
                {p}{i < VENUE.phones.length - 1 ? ", " : ""}
              </a>
            ))}
          </p>
        </div>
        <div className="sm:text-right">
          <p>
            <a href="https://instagram.com/grandcinemas" className="hover:text-ink">Instagram</a>{" "}
            <span aria-hidden>/</span>{" "}
            <a href="https://facebook.com/GrandCinemasNG/" className="hover:text-ink">Facebook</a>{" "}
            <span aria-hidden>/</span>{" "}
            <a href="https://twitter.com/GrandCinemasNG" className="hover:text-ink">X</a>
          </p>
          <p className="mt-2">
            <Link href="/terms" className="hover:text-ink">Ticket terms</Link> <span aria-hidden>/</span>{" "}
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          </p>
          <p className="mt-2">© {new Date().getFullYear()} Grand Cinemas</p>
        </div>
      </div>
    </footer>
  );
}
