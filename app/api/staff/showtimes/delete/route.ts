import { isValidDate, lagosDate } from "@/lib/format";
import { sameOrigin, seeOther, staffGuard } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  if (await staffGuard()) return seeOther("/staff/login");
  const f = await req.formData();
  const id = String(f.get("id") ?? "");
  const date = String(f.get("date") ?? "");
  const day = isValidDate(date) ? date : lagosDate();
  const r = await store.deleteShowtime(id);
  const q = r.ok ? `notice=${encodeURIComponent("Showing deleted.")}` : `error=${encodeURIComponent(r.error ?? "Couldn't delete that showing.")}`;
  return seeOther(`/staff/schedule?date=${day}&${q}`);
}
