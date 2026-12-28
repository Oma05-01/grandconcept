import Link from "next/link";
import { notFound } from "next/navigation";
import { Poster } from "@/components/Showtimes";
import { StaffHeader } from "@/components/StaffChrome";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit film — Grand Cinemas staff" };

const field = "mt-1 w-full rounded-md border border-line bg-card px-3 py-2.5 focus:border-ink/40";

export default async function EditFilm({ params }: PageProps<"/staff/films/[id]">) {
  await requireStaff();
  const { id } = await params;
  const f = await store.getFilmById(id);
  if (!f) notFound();

  return (
    <>
      <StaffHeader active="/staff/films" />
      <main className="mx-auto w-full max-w-3xl px-5 py-8">
        <Link href="/staff/films" className="text-sm text-muted hover:text-ink">Back to films</Link>
        <div className="mt-3 flex items-center gap-4">
          <Poster src={f.posterUrl} title={f.title} className="aspect-[27/34] w-16 shrink-0 rounded" />
          <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight">Edit {f.title}</h1>
        </div>
        <form action="/api/staff/films/update" method="post" className="mt-8 space-y-4">
          <input type="hidden" name="id" value={f.id} />
          <label className="block"><span className="text-sm font-medium">Title</span><input name="title" required defaultValue={f.title} className={field} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-sm font-medium">Genre</span><input name="genre" defaultValue={f.genre} className={field} /></label>
            <label className="block"><span className="text-sm font-medium">Age rating</span><input name="rating" defaultValue={f.rating} className={field} /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-sm font-medium">Runtime (minutes)</span><input name="runtime" type="number" min={0} defaultValue={f.runtimeMins || ""} className={field} /></label>
            <label className="block"><span className="text-sm font-medium">Release date</span><input name="releaseDate" type="date" defaultValue={f.releaseDate ?? ""} className={field} /></label>
          </div>
          <label className="block"><span className="text-sm font-medium">Synopsis</span><textarea name="synopsis" rows={4} defaultValue={f.synopsis} className={field} /></label>
          <label className="block"><span className="text-sm font-medium">Poster image link</span><input name="posterUrl" type="url" defaultValue={f.posterUrl ?? ""} placeholder="https://…" className={field} /></label>
          <label className="block"><span className="text-sm font-medium">Trailer link</span><input name="trailerUrl" type="url" defaultValue={f.trailerUrl ?? ""} placeholder="https://youtube.com/…" className={field} /></label>
          <label className="block">
            <span className="text-sm font-medium">List under</span>
            <select name="status" defaultValue={f.status} className={field}>
              <option value="now_showing">Now showing</option>
              <option value="coming_soon">Coming soon</option>
            </select>
          </label>
          <p className="text-sm text-muted">The film&apos;s web address stays the same, so shared links keep working.</p>
          <button className="rounded-md bg-ink px-6 py-3 font-medium text-white hover:bg-magenta">Save changes</button>
        </form>
      </main>
    </>
  );
}
