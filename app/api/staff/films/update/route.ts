import { isValidDate } from "@/lib/format";
import { sameOrigin, seeOther, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

const url = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return /^https:\/\/\S+$/.test(s) ? s : null;
};

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  if (await staffGuard()) return seeOther("/staff/login");
  const f = await req.formData();
  const id = String(f.get("id") ?? "");
  const existing = await store.getFilmById(id);
  if (!existing) return seeOther(`/staff/films?error=${encodeURIComponent("That film no longer exists.")}`);
  const title = String(f.get("title") ?? "").trim().slice(0, 120);
  if (!title) return seeOther(`/staff/films/${id}`);
  const releaseDate = String(f.get("releaseDate") ?? "");
  await store.updateFilm(id, {
    title,
    genre: String(f.get("genre") ?? "").trim().slice(0, 60),
    synopsis: String(f.get("synopsis") ?? "").trim().slice(0, 1000),
    rating: String(f.get("rating") ?? "").trim().slice(0, 8) || "TBC",
    runtimeMins: Math.max(0, Math.round(Number(f.get("runtime")) || 0)),
    posterUrl: url(f.get("posterUrl")),
    trailerUrl: url(f.get("trailerUrl")),
    status: f.get("status") === "now_showing" ? "now_showing" : "coming_soon",
    releaseDate: isValidDate(releaseDate) ? releaseDate : null,
  });
  return seeOther(`/staff/films?notice=${encodeURIComponent(`Saved ${title}.`)}`);
}
