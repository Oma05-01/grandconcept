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
  const title = String(f.get("title") ?? "").trim().slice(0, 120);
  if (!title) return seeOther(`/staff/films?error=${encodeURIComponent("Enter the film's title.")}`);
  const slug = title.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 80);
  const releaseDate = String(f.get("releaseDate") ?? "");
  const r = await store.createFilm({
    slug,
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
  const q = r.ok ? `notice=${encodeURIComponent(`Added ${title}.`)}` : `error=${encodeURIComponent(r.error ?? "Couldn't add the film.")}`;
  return seeOther(`/staff/films?${q}`);
}
