"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { naira } from "@/lib/format";

/** Refund an online booking, or cancel a box-office sale. Asks for confirmation first. */
export default function RefundButton({ refCode, amount, boxOffice }: { refCode: string; amount: number; boxOffice: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = boxOffice ? "Cancel sale" : "Refund";

  async function go() {
    const question = boxOffice
      ? `Cancel box-office sale ${refCode}? The seats go back on sale. Give the customer their cash back at the counter.`
      : `Refund ${naira(amount)} for ${refCode}? Flutterwave sends the money back to the customer (it can take several working days), and the seats go back on sale. This can't be undone.`;
    if (!window.confirm(question)) return;
    const reason = boxOffice ? "" : window.prompt("Reason for the refund (optional)", "") ?? "";
    setBusy(true);
    setError(null);
    const res = await fetch("/api/staff/refund", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ref: refCode, reason }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.status === 401) return router.push("/staff/login");
    if (!res.ok) return setError(data.error ?? "Couldn't refund this booking.");
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="rounded-md border border-line px-2.5 py-1 text-sm text-muted hover:border-magenta hover:text-magenta-dark disabled:opacity-50"
      >
        {busy ? "Working…" : label}
      </button>
      {error && <span role="alert" className="max-w-[16rem] text-xs text-magenta-dark">{error}</span>}
    </span>
  );
}
