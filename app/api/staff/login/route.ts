import { newSessionCookie, passwordMatches, sameOrigin, seeOther, staffPassword } from "@/lib/staff-auth";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  if (!staffPassword()) return seeOther("/staff/login?error=unset");
  const form = await req.formData();
  const password = String(form.get("password") ?? "");
  // Small delay makes password guessing slower.
  await new Promise((r) => setTimeout(r, 400));
  if (!passwordMatches(password)) return seeOther("/staff/login?error=wrong");
  return seeOther("/staff", { "Set-Cookie": newSessionCookie() });
}
