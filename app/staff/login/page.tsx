import { redirect } from "next/navigation";
import { Wordmark } from "@/components/SiteChrome";
import { isStaff, staffPassword, usingDevPassword } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff sign in — Grand Cinemas" };

const ERRORS: Record<string, string> = {
  wrong: "That password isn't right. Check with your manager if it has changed.",
  unset: "Staff sign-in isn't set up yet. Add STAFF_PASSWORD to the site's environment variables.",
};

export default async function StaffLogin({ searchParams }: PageProps<"/staff/login">) {
  if (await isStaff()) redirect("/staff");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  const notSet = !staffPassword();

  return (
    <main className="flex min-h-dvh items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <Wordmark />
        <h1 className="mt-8 font-display text-4xl font-extrabold tracking-tight">Staff sign in</h1>
        <p className="mt-2 text-muted">For checking tickets at the door and managing showings.</p>
        <form action="/api/staff/login" method="post" className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium">Staff password</span>
            <input
              name="password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              disabled={notSet}
              className="mt-1 w-full rounded-md border border-line bg-card px-3 py-2.5 focus:border-ink/40"
            />
          </label>
          {(message || notSet) && (
            <p role="alert" className="rounded-md bg-magenta/10 px-3 py-2 text-sm text-magenta-dark">
              {message ?? ERRORS.unset}
            </p>
          )}
          <button disabled={notSet} className="w-full rounded-md bg-ink px-5 py-3 font-medium text-white hover:bg-magenta disabled:opacity-50">
            Sign in
          </button>
        </form>
        {usingDevPassword() && (
          <p className="mt-6 text-sm text-muted">
            Local development: the password is <code className="rounded bg-line px-1">staff-demo</code> until you set STAFF_PASSWORD.
          </p>
        )}
      </div>
    </main>
  );
}
