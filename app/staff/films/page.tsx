import { Poster } from "@/components/Showtimes";
import { StaffHeader } from "@/components/StaffChrome";
import { formatReleaseDate, runtime } from "@/lib/format";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Films — Grand Cinemas staff" };

const field = "mt-1 w-full rounded-md border border-line bg-card px-3 py-2.5 focus:border-ink/40";

export default async function FilmsPage({ searchParams }: PageProps<"/staff/films">) {
  await requireStaff();
  const sp = await searchParams;
  const notice = typeof sp.notice === "string" ? sp.notice : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  const films = await store.listFilms();
  const groups = [
    { title: "Now showing", list: films.filter((f) => f.status === "now_showing"), move: "coming_soon", moveLabel: "Move to coming soon" },
    { title: "Coming soon", list: films.filter((f) => f.status === "coming_soon"), move: "now_showing", moveLabel: "Start showing" },
  ] as const;

  return (
    <>
      <StaffHeader active="/staff/films" />
      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Films</h1>
        {(notice || error) && (
          <p role={error ? "alert" : "status"} className={`mt-6 rounded-md px-4 py-3 text-sm ${error ? "bg-magenta/10 text-magenta-dark" : "bg-[#1f7a4d]/10 text-[#1f7a4d]"}`}>
            {error ?? notice}
          </p>
        )}
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-10">
            {groups.map((g) => (
              <section key={g.title}>
                <h2 className="text-lg font-medium">{g.title} ({g.list.length})</h2>
                <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
                  {g.list.map((f) => (
                    <li key={f.id} className="flex items-center gap-4 px-4 py-3">
                      <Poster src={f.posterUrl} title={f.title} className="aspect-[27/34] w-10 shrink-0 rounded" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{f.title}</span>
                        <span className="text-sm text-muted">
                          {[f.genre, runtime(f.runtimeMins), f.rating, f.releaseDate && f.status === "coming_soon" ? `opens ${formatReleaseDate(f.releaseDate)}` : ""].filter(Boolean).join(", ")}
                        </span>
                      </span>
                      <a href={`/staff/films/${f.id}`} className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted hover:bg-ink/5 hover:text-ink">Edit</a>
                      <form action="/api/staff/films/status" method="post">
                        <input type="hidden" name="id" value={f.id} />
                        <input type="hidden" name="status" value={g.move} />
                        <button className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted hover:bg-ink/5 hover:text-ink">{g.moveLabel}</button>
                      </form>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section className="self-start rounded-xl border border-line bg-card p-5">
            <h2 className="text-lg font-medium">Add a film</h2>
            <form action="/api/staff/films" method="post" className="mt-4 space-y-4">
              <label className="block"><span className="text-sm font-medium">Title</span><input name="title" required className={field} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="text-sm font-medium">Genre</span><input name="genre" placeholder="Drama" className={field} /></label>
                <label className="block"><span className="text-sm font-medium">Age rating</span><input name="rating" placeholder="12A" className={field} /></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="text-sm font-medium">Runtime (minutes)</span><input name="runtime" type="number" min={0} className={field} /></label>
                <label className="block"><span className="text-sm font-medium">Release date</span><input name="releaseDate" type="date" className={field} /></label>
              </div>
              <label className="block"><span className="text-sm font-medium">Synopsis</span><textarea name="synopsis" rows={3} className={field} /></label>
              <label className="block"><span className="text-sm font-medium">Poster image link</span><input name="posterUrl" type="url" placeholder="https://…" className={field} /></label>
              <label className="block"><span className="text-sm font-medium">Trailer link</span><input name="trailerUrl" type="url" placeholder="https://youtube.com/…" className={field} /></label>
              <label className="block">
                <span className="text-sm font-medium">List under</span>
                <select name="status" className={field} defaultValue="coming_soon">
                  <option value="coming_soon">Coming soon</option>
                  <option value="now_showing">Now showing</option>
                </select>
              </label>
              <button className="w-full rounded-md bg-ink px-5 py-3 font-medium text-white hover:bg-magenta">Add film</button>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
