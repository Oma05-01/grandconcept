"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { naira } from "@/lib/format";

declare global {
  interface Window {
    FlutterwaveCheckout?: (opts: Record<string, unknown>) => { close: () => void };
  }
}

type Props = {
  booking: { ref: string; amount: number; expiresAt: string; name: string; email: string; phone: string };
  description: string;
  flutterwavePublicKey: string | null;
};

function useCountdown(expiresAt: string) {
  const [left, setLeft] = useState(() => Math.max(0, Date.parse(expiresAt) - Date.now()));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Date.parse(expiresAt) - Date.now())), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  return left;
}

export default function CheckoutClient({ booking, description, flutterwavePublicKey }: Props) {
  const router = useRouter();
  const left = useCountdown(booking.expiresAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const mins = Math.floor(left / 60000);
  const secs = Math.floor((left % 60000) / 1000).toString().padStart(2, "0");
  const expired = left <= 0;

  useEffect(() => {
    if (expired) router.refresh();
  }, [expired, router]);

  async function confirm(url: string, body: object) {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (res.ok && data.status === "paid") {
      router.push(`/ticket/${booking.ref}`);
      return;
    }
    if (data.status === "cancelled") {
      router.refresh();
      return;
    }
    setError(data.error ?? "We couldn't confirm your payment. If you were charged, call us with your booking reference.");
    setBusy(false);
  }

  function payWithFlutterwave() {
    if (!window.FlutterwaveCheckout || !flutterwavePublicKey) return;
    setBusy(true);
    setError(null);
    const modal = window.FlutterwaveCheckout({
      public_key: flutterwavePublicKey,
      tx_ref: booking.ref,
      amount: booking.amount,
      currency: "NGN",
      payment_options: "card, banktransfer, ussd",
      customer: { email: booking.email, phone_number: booking.phone, name: booking.name },
      customizations: { title: "Grand Cinemas", description },
      callback: (payment: { transaction_id?: number; id?: number }) => {
        modal.close();
        confirm("/api/payments/verify", { ref: booking.ref, transactionId: payment.transaction_id ?? payment.id });
      },
      onclose: (incomplete: boolean) => {
        if (incomplete !== false) setBusy(false);
      },
    });
  }

  return (
    <div className="mt-6">
      <p className={`text-sm ${left < 120000 ? "text-[#f3a6d1]" : "text-white/70"}`} aria-live="polite">
        {expired ? "Your seat hold has ended." : <>Your seats are held for <span className="font-medium tabular-nums text-white">{mins}:{secs}</span></>}
      </p>

      {flutterwavePublicKey ? (
        <>
          <Script src="https://checkout.flutterwave.com/v3.js" onReady={() => setScriptReady(true)} />
          <button
            type="button"
            onClick={payWithFlutterwave}
            disabled={busy || expired || !scriptReady}
            className="mt-3 w-full rounded-md bg-magenta px-6 py-4 text-lg font-medium transition-colors hover:bg-magenta-dark disabled:opacity-60"
          >
            {busy ? "Confirming payment…" : `Pay ${naira(booking.amount)}`}
          </button>
          <p className="mt-3 text-center text-sm text-white/60">Card, bank transfer or USSD, processed securely by Flutterwave.</p>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => { setBusy(true); setError(null); confirm("/api/payments/simulate", { ref: booking.ref }); }}
            disabled={busy || expired}
            className="mt-3 w-full rounded-md bg-magenta px-6 py-4 text-lg font-medium transition-colors hover:bg-magenta-dark disabled:opacity-60"
          >
            {busy ? "Confirming payment…" : `Pay ${naira(booking.amount)}`}
          </button>
          <p className="mt-3 text-center text-sm text-white/60">
            Demo mode: no Flutterwave keys are set, so this button marks the booking as paid without charging anything.
          </p>
        </>
      )}

      {error && <p role="alert" className="mt-4 rounded-md bg-magenta/20 px-4 py-3 text-sm">{error}</p>}
      <p className="mt-6 text-center text-xs text-white/50">
        By paying you agree to the <a href="/terms" target="_blank" className="underline hover:text-white">ticket terms</a>.
      </p>
      <p className="mt-8 text-center text-xs text-white/40">Booking reference {booking.ref}</p>
    </div>
  );
}
