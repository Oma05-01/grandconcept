"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { calcFee, type FeeSettings } from "@/lib/fees";
import { MAX_SEATS, naira } from "@/lib/format";
import type { Screen } from "@/lib/types";

type Props = { showtimeId: string; screen: Screen; taken: string[]; price: number; fees: FeeSettings };

export default function SeatPicker({ showtimeId, screen, taken: initialTaken, price, fees }: Props) {
  const router = useRouter();
  const [taken, setTaken] = useState(() => new Set(initialTaken));
  const [selected, setSelected] = useState<string[]>([]);
  const [step, setStep] = useState<"seats" | "details">("seats");
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggle(seat: string) {
    setError(null);
    setSelected((cur) => {
      if (cur.includes(seat)) return cur.filter((s) => s !== seat);
      if (cur.length >= MAX_SEATS) {
        setError(`You can book up to ${MAX_SEATS} seats at a time.`);
        return cur;
      }
      return [...cur, seat];
    });
  }

  async function hold(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ showtimeId, seats: selected, customerName: form.name, customerEmail: form.email, customerPhone: form.phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.takenSeats?.length) {
          setTaken((t) => new Set([...t, ...data.takenSeats]));
          setSelected((cur) => cur.filter((s) => !data.takenSeats.includes(s)));
          setStep("seats");
          setError(`${data.takenSeats.join(", ")} ${data.takenSeats.length > 1 ? "were" : "was"} just booked by someone else. Pick another seat.`);
        } else {
          setError(data.error ?? "Couldn't hold your seats. Try again.");
        }
        setBusy(false);
        return;
      }
      router.push(`/checkout/${data.ref}`);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  const subtotal = selected.length * price;
  const fee = selected.length ? calcFee(subtotal, fees) : 0;
  const total = subtotal + fee;
  const sortedSel = [...selected].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  return (
    <>
      {step === "seats" ? (
        <section aria-labelledby="seat-heading" className="mt-10">
          <h2 id="seat-heading" className="sr-only">Choose your seats</h2>
          <div className="screen-glow mx-auto max-w-3xl pt-1">
            <div className="mx-auto h-1.5 w-4/5 rounded-full bg-gradient-to-r from-magenta via-[#e9a5d0] to-blue" />
            <p className="mt-2 text-center text-xs text-white/50">Screen</p>
          </div>

          <div className="-mx-5 mt-8 overflow-x-auto px-5 pb-2">
            <div className="mx-auto w-max space-y-1 sm:space-y-2" role="group" aria-label={`Seats in ${screen.name}`}>
              {screen.rows.map((row) => (
                <div key={row} className="flex items-center gap-[3px] sm:gap-1.5">
                  <span className="w-3 text-center text-[10px] text-white/40 sm:w-5 sm:text-xs" aria-hidden>{row}</span>
                  {Array.from({ length: screen.seatsPerRow }, (_, i) => {
                    const n = i + 1;
                    const seat = `${row}${n}`;
                    const isTaken = taken.has(seat);
                    const isSel = selected.includes(seat);
                    return (
                      <span key={seat} className={`flex ${screen.aisleAfter.includes(n) ? "mr-2 sm:mr-6" : ""}`}>
                        <button
                          type="button"
                          disabled={isTaken}
                          onClick={() => toggle(seat)}
                          aria-pressed={isSel}
                          aria-label={`Seat ${seat}${isTaken ? ", taken" : isSel ? ", selected" : ""}`}
                          className={`h-5 w-[18px] rounded-t-md rounded-b-[2px] text-[0px] font-semibold transition-colors sm:h-8 sm:w-8 sm:rounded-t-lg sm:text-[10px] ${
                            isTaken
                              ? "cursor-not-allowed bg-sold text-transparent"
                              : isSel
                                ? "bg-magenta text-white"
                                : "bg-seat text-transparent hover:bg-white hover:text-hall"
                          }`}
                        >
                          {n}
                        </button>
                      </span>
                    );
                  })}
                  <span className="w-3 text-center text-[10px] text-white/40 sm:w-5 sm:text-xs" aria-hidden>{row}</span>
                </div>
              ))}
            </div>
          </div>

          <ul className="mt-6 flex justify-center gap-6 text-sm text-white/70">
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-sm bg-seat" />Free</li>
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-sm bg-magenta" />Your seats</li>
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-sm bg-sold" />Taken</li>
          </ul>
        </section>
      ) : (
        <form id="details" onSubmit={hold} className="mx-auto mt-10 max-w-md space-y-4">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">Where should we send your ticket?</h2>
          <p className="text-white/70">Your ticket and its QR code appear as soon as you pay. Staff scan it at the door.</p>
          {(
            [
              ["name", "Full name", "text", "name"],
              ["email", "Email", "email", "email"],
              ["phone", "Phone number", "tel", "tel"],
            ] as const
          ).map(([key, label, type, auto]) => (
            <label key={key} className="block">
              <span className="text-sm text-white/80">{label}</span>
              <input
                required
                type={type}
                autoComplete={auto}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-hall-2 px-3 py-2.5 text-white placeholder:text-white/30 focus:border-white/40"
                {...(key === "phone" ? { pattern: "[0-9+ ]{10,15}", placeholder: "0803 000 0000" } : {})}
              />
            </label>
          ))}
          <button type="button" onClick={() => setStep("seats")} className="text-sm text-white/60 hover:text-white">
            Change seats
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mx-auto mt-6 max-w-md rounded-md bg-magenta/20 px-4 py-3 text-center text-sm text-white">
          {error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-hall/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <div aria-live="polite">
            {selected.length ? (
              <>
                <p className="text-sm text-white/60">
                  {selected.length} {selected.length === 1 ? "seat" : "seats"}: {sortedSel.join(", ")}
                  {fee > 0 && <>, incl. {naira(fee)} booking fee</>}
                </p>
                <p className="font-display text-3xl font-extrabold leading-none">{naira(total)}</p>
              </>
            ) : (
              <p className="text-white/70">Tap a seat to choose it</p>
            )}
          </div>
          {step === "seats" ? (
            <button
              type="button"
              disabled={!selected.length}
              onClick={() => { setError(null); setStep("details"); }}
              className="rounded-md bg-magenta px-6 py-3 font-medium text-white transition-colors hover:bg-magenta-dark disabled:bg-white/10 disabled:text-white/40"
            >
              Continue
            </button>
          ) : (
            <button
              type="submit"
              form="details"
              disabled={busy}
              className="rounded-md bg-magenta px-6 py-3 font-medium text-white transition-colors hover:bg-magenta-dark disabled:opacity-60"
            >
              {busy ? "Holding seats…" : "Hold seats and pay"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
