import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const STAFF_COOKIE = "gc_staff";
const SESSION_HOURS = 12;
const DEV_PASSWORD = "staff-demo";

/** The shared staff password. In development it falls back to a demo password; in production it must be set. */
export function staffPassword(): string | null {
  const p = process.env.STAFF_PASSWORD?.trim();
  if (p) return p;
  return process.env.NODE_ENV === "production" ? null : DEV_PASSWORD;
}

export const usingDevPassword = () => !process.env.STAFF_PASSWORD?.trim() && process.env.NODE_ENV !== "production";

// Changing the password signs every device out.
const key = () => `${staffPassword()}|${process.env.TICKET_SECRET || "dev-only-ticket-secret-change-me"}`;
const sign = (v: string) => createHmac("sha256", key()).update(v).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(input: string): boolean {
  const p = staffPassword();
  return !!p && safeEqual(sign(input), sign(p));
}

export function newSessionCookie(): string {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const value = `${exp}.${sign(String(exp))}`;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${STAFF_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_HOURS * 3600}${secure}`;
}

export const clearSessionCookie = () => `${STAFF_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

function validSession(value: string | undefined): boolean {
  if (!value || !staffPassword()) return false;
  const [exp, sig] = value.split(".");
  return !!exp && !!sig && Number(exp) > Date.now() && safeEqual(sig, sign(exp));
}

export async function isStaff(): Promise<boolean> {
  return validSession((await cookies()).get(STAFF_COOKIE)?.value);
}

/** Use at the top of every staff page. */
export async function requireStaff(): Promise<void> {
  if (!(await isStaff())) redirect("/staff/login");
}

/** Use at the top of every staff API route. Returns a 401 response if not signed in. */
export async function staffGuard(): Promise<Response | null> {
  return (await isStaff()) ? null : Response.json({ error: "Your staff session has ended. Sign in again." }, { status: 401 });
}

/** Staff forms post to the same site only. Blocks other sites from submitting forms on a signed-in device. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export function seeOther(location: string, extraHeaders: Record<string, string> = {}): Response {
  return new Response(null, { status: 303, headers: { Location: location, ...extraHeaders } });
}
