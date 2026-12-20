import Link from "next/link";
import { dayLabel, formatDayShort, formatTime, naira } from "@/lib/format";
import type { Showtime } from "@/lib/types";

/** A showtime as a ticket stub. Past times are shown but can't be booked. */
export function ShowtimeStub({ st, now }: { st: Showtime; now: number }) {
  const past = Date.parse(st.startsAt) <= now;
  const [time, ampm] = formatTime(st.startsAt).split(/\s/);
  const inner = (
    <>
      <span className="font-display text-2xl font-extrabold leading-none tabular-nums">{time}</span>
      <span className="ml-0.5 font-display text-sm font-semibold">{ampm}</span>
    </>
  );
  if (past) {
    return (
      <span className="stub inline-flex items-baseline bg-line/60 px-5 py-2.5 text-muted/60 line-through decoration-1" aria-label={`${formatTime(st.startsAt)}, started`}>
        {inner}
      </span>
    );
  }
  return (
    <Link
      href={`/book/${st.id}`}
      className="stub inline-flex items-baseline bg-ink px-5 py-2.5 text-white transition-colors hover:bg-magenta"
      aria-label={`Book ${formatTime(st.startsAt)}, ${naira(st.price)}`}
    >
      {inner}
    </Link>
  );
}

/** Seven-day selector. Each day is a real link, so it works without JavaScript and can be shared. */
export function DateStrip({ days, selected, basePath, today }: { days: string[]; selected: string; basePath: string; today: string }) {
  return (
    <nav aria-label="Choose a day" className="-mx-5 overflow-x-auto px-5">
      <ul className="flex gap-2">
        {days.map((d) => {
          const active = d === selected;
          const { day, month } = formatDayShort(d);
          return (
            <li key={d}>
              <Link
                href={`${basePath}?date=${d}#showtimes`}
                scroll={false}
                aria-current={active ? "date" : undefined}
                className={`flex w-[4.6rem] flex-col items-center rounded-lg border px-2 py-2 transition-colors ${
                  active ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:border-ink/40"
                }`}
              >
                <span className={`text-xs ${active ? "text-white/70" : "text-muted"}`}>{dayLabel(d, today)}</span>
                <span className="font-display text-2xl font-extrabold leading-tight">{day}</span>
                <span className={`text-xs ${active ? "text-white/70" : "text-muted"}`}>{month}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Poster({ src, title, className = "" }: { src: string | null; title: string; className?: string }) {
  if (!src) {
    return (
      <div className={`flex items-end bg-gradient-to-br from-magenta to-blue p-3 ${className}`}>
        <span className="font-display text-xl font-extrabold leading-none text-white">{title}</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`${title} poster`} className={`object-cover ${className}`} loading="lazy" />;
}
