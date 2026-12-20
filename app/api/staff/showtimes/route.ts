import { addDays, formatDayLong, isValidDate, lagosDate, lagosDayStartIso } from "@/lib/format";
import { sameOrigin, seeOther, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

const CLEANING_MINUTES = 20;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  const denied = await staffGuard();
  if (denied) return seeOther("/staff/login");

  const f = await req.formData();
  const filmId = String(f.get("filmId") ?? "");
  const screenId = String(f.get("screenId") ?? "");
  const date = String(f.get("date") ?? "");
  const time = String(f.get("time") ?? "");
  const price = Math.round(Number(f.get("price")));
  const repeat = Math.min(Math.max(Number(f.get("repeat")) || 1, 1), 14);
  const back = (q: string) => seeOther(`/staff/schedule?date=${isValidDate(date) ? date : lagosDate()}&${q}`);

  const films = await store.listFilms();
  const film = films.find((x) => x.id === filmId);
  const screens = await store.listScreens();
  if (!film || !screens.some((s) => s.id === screenId)) return back("error=" + encodeURIComponent("Choose a film and a screen."));
  if (!isValidDate(date) || !/^\d{2}:\d{2}$/.test(time)) return back("error=" + encodeURIComponent("Enter a date and start time."));
  if (!Number.isFinite(price) || price < 0) return back("error=" + encodeURIComponent("Enter a ticket price."));

  const runtime = (film.runtimeMins || 150) + CLEANING_MINUTES;
  const added: string[] = [];
  const skipped: string[] = [];

  for (let i = 0; i < repeat; i++) {
    const day = addDays(date, i);
    const startsAt = new Date(`${day}T${time}:00+01:00`);
    if (startsAt.getTime() < Date.now()) {
      skipped.push(`${formatDayLong(day)} (already past)`);
      continue;
    }
    // Same screen, overlapping times? Skip that day.
    const sameDay = await store.listShowtimeStats(lagosDayStartIso(day), lagosDayStartIso(addDays(day, 1)));
    const start = startsAt.getTime();
    const end = start + runtime * 60_000;
    const clash = sameDay.find((s) => {
      if (s.screenId !== screenId) return false;
      const sStart = Date.parse(s.startsAt);
      const sEnd = sStart + ((s.film.runtimeMins || 150) + CLEANING_MINUTES) * 60_000;
      return start < sEnd && sStart < end;
    });
    if (clash) {
      skipped.push(`${formatDayLong(day)} (${clash.film.title} is on that screen)`);
      continue;
    }
    await store.createShowtime({ filmId, screenId, startsAt: startsAt.toISOString(), price });
    added.push(day);
  }

  const parts = [];
  if (added.length) parts.push(`Added ${film.title} at ${time} on ${added.length} ${added.length === 1 ? "day" : "days"}.`);
  if (skipped.length) parts.push(`Skipped: ${skipped.join("; ")}.`);
  const key = added.length ? "notice" : "error";
  return back(`${key}=${encodeURIComponent(parts.join(" "))}`);
}
