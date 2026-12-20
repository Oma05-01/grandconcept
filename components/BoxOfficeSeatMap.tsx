"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { naira } from "@/lib/format";
import type { Screen } from "@/lib/types";

export type SeatState = "online" | "online_in" | "box" | "box_in" | "held";

const COLOR: Record<SeatState, string> = {
  online: "bg-magenta",
  online_in: "bg-magenta",
  box: "bg-blue",
  box_in: "bg-blue",
  held: "bg-[#e7a83b]",
};
const LABEL: Record<SeatState, string> = {
  online: "sold online",
  online_in: "sold online, admitted",
  box: "sold at box office",
  box_in: "sold at box office, admitted",
  held: "held during checkout",
};

/** Staff view of a showing. Free seats can be selected and sold to walk-in customers. */
export default function BoxOfficeSeatMap({ showtimeId, screen, seats, price }: { showtimeId: string; screen: Screen; seats: Record<string, SeatState>; price: number }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const toggle = (s: string) => {
    setMessage(null);
    setSelected((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  };

  async function sell() {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/staff/box-office", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ showtimeId, seats: selected }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setMessage({ kind: "ok", text: `Sold ${selected.length} ${selected.length === 1 ? "seat" : "seats"} (${sortSeats(selected).join(", ")}). Reference ${data.ref}.` });
      setSelected([]);
      router.refresh();
    } else if (res.status === 401) {
      router.push("/staff/login");
    } else {
      setMessage({ kind: "error", text: data.takenSeats?.length ? `${data.takenSeats.join(", ")} sold online a moment ago. Pick other seats.` : data.error ?? "Couldn't record the sale." });
      setSelected((cur) => cur.filter((s) => !data.takenSeats?.includes(s)));
      router.refresh();
    }
  }

  return (
    <div>
      <div className="screen-glow mx-auto max-w-2xl">
        <div className="mx-auto h-1.5 w-4/5 rounded-full bg-gradient-to-r from-magenta via-[#e9a5d0] to-blue" />
        <p className="mt-2 text-center text-xs text-white/50">Screen</p>
      </div>
      <div className="-mx-5 mt-6 overflow-x-auto px-5">
        <div className="mx-auto w-max space-y-1 sm:space-y-1.5" role="group" aria-label={`Seats in ${screen.name}`}>
          {screen.rows.map((row) => (
            <div key={row} className="flex items-center gap-[3px] sm:gap-1.5">
              <span className="w-4 text-center text-xs text-white/40" aria-hidden>{row}</span>
              {Array.from({ length: screen.seatsPerRow }, (_, i) => {
                const n = i + 1;
                const seat = `${row}${n}`;
                const state = seats[seat];
                const isSel = selected.includes(seat);
                return (
                  <span key={seat} className={`flex ${screen.aisleAfter.includes(n) ? "mr-2 sm:mr-5" : ""}`}>
                    <button
                      type="button"
                      disabled={!!state}
                      onClick={() => toggle(seat)}
                      aria-pressed={state ? undefined : isSel}
                      aria-label={`Seat ${seat}, ${state ? LABEL[state] : isSel ? "selected" : "free"}`}
                      title={`${seat}${state ? `: ${LABEL[state]}` : ""}`}
                      className={`relative h-5 w-[18px] rounded-t-md rounded-b-[2px] sm:h-7 sm:w-7 ${
                        state ? `${COLOR[state]} cursor-default` : isSel ? "bg-white ring-2 ring-white ring-offset-2 ring-offset-hall" : "bg-white/20 hover:bg-white/40"
                      }`}
                    >
                      {(state === "online_in" || state === "box_in") && (
                        <span className="absolute inset-0 m-auto h-1.5 w-1.5 rounded-full bg-white sm:h-2 sm:w-2" aria-hidden />
                      )}
                    </button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-white/50">A white dot means the ticket has been scanned at the door.</p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <p className="text-white/80" aria-live="polite">
          {selected.length
            ? <>Walk-in sale: {sortSeats(selected).join(", ")}, <span className="font-display text-2xl font-extrabold text-white">{naira(selected.length * price)}</span></>
            : "Tap free seats to sell them to a walk-in customer."}
        </p>
        <button
          type="button"
          onClick={sell}
          disabled={!selected.length || busy}
          className="rounded-md bg-blue px-5 py-3 font-medium text-white hover:bg-[#23408a] disabled:bg-white/10 disabled:text-white/40"
        >
          {busy ? "Recording sale…" : "Record box-office sale"}
        </button>
      </div>
      {message && (
        <p role={message.kind === "error" ? "alert" : "status"} className={`mt-4 rounded-md px-4 py-3 text-sm ${message.kind === "ok" ? "bg-white/10" : "bg-magenta/30"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}

function sortSeats(s: string[]) {
  return [...s].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
