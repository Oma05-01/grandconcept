import { sameOrigin, seeOther, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  if (await staffGuard()) return seeOther("/staff/login");
  const f = await req.formData();
  const status = f.get("status") === "now_showing" ? "now_showing" : "coming_soon";
  await store.setFilmStatus(String(f.get("id") ?? ""), status);
  const label = status === "now_showing" ? "Now showing" : "Coming soon";
  return seeOther(`/staff/films?notice=${encodeURIComponent(`Moved to ${label}.`)}`);
}
