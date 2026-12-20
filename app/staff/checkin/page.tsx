import Scanner from "@/components/Scanner";
import { StaffHeader } from "@/components/StaffChrome";
import { requireStaff } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check in — Grand Cinemas staff" };

export default async function CheckinPage() {
  await requireStaff();
  return (
    <>
      <StaffHeader active="/staff/checkin" />
      <main className="mx-auto w-full max-w-md px-5 py-6">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Check tickets</h1>
        <p className="mt-1 text-muted">Point the camera at the QR code on the customer&apos;s ticket.</p>
        <Scanner />
      </main>
    </>
  );
}
