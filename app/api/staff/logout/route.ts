import { clearSessionCookie, sameOrigin, seeOther } from "@/lib/staff-auth";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  return seeOther("/staff/login", { "Set-Cookie": clearSessionCookie() });
}
