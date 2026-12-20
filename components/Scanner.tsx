"use client";

import jsQR from "jsqr";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CheckinResult } from "@/lib/types";

type Camera = "starting" | "on" | "blocked" | "unsupported" | "off";

const TONE: Record<CheckinResult["result"], { box: string; title: string }> = {
  admitted: { box: "bg-[#1f7a4d] text-white", title: "Valid ticket" },
  already_used: { box: "bg-[#b3261e] text-white", title: "Already used" },
  invalid: { box: "bg-[#b3261e] text-white", title: "Not valid" },
  wrong_time: { box: "bg-[#e7a83b] text-ink", title: "Wrong showing" },
};

export default function Scanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pausedRef = useRef(false);
  const [camera, setCamera] = useState<Camera>("starting");
  const [result, setResult] = useState<(CheckinResult & { code: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState("");

  const check = useCallback(
    async (code: string, force = false) => {
      pausedRef.current = true;
      setBusy(true);
      try {
        const res = await fetch("/api/staff/checkin", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code, force }),
        });
        if (res.status === 401) {
          router.push("/staff/login");
          return;
        }
        const data: CheckinResult = await res.json();
        setResult({ ...data, code });
        navigator.vibrate?.(data.result === "admitted" ? 120 : [80, 60, 80, 60, 80]);
      } catch {
        setResult({ result: "invalid", message: "No connection. Check the internet and scan again.", code });
      } finally {
        setBusy(false);
      }
    },
    [router],
  );

  // Camera + scan loop
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let stopped = false;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera("unsupported");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        setCamera("on");
        const tick = (t: number) => {
          raf = requestAnimationFrame(tick);
          if (pausedRef.current || t - last < 200 || v.readyState < 2) return;
          last = t;
          const c = canvasRef.current!;
          const scale = Math.min(1, 640 / v.videoWidth);
          c.width = Math.round(v.videoWidth * scale);
          c.height = Math.round(v.videoHeight * scale);
          const ctx = c.getContext("2d", { willReadFrequently: true })!;
          ctx.drawImage(v, 0, 0, c.width, c.height);
          const img = ctx.getImageData(0, 0, c.width, c.height);
          const qr = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
          if (qr?.data) check(qr.data);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        setCamera("blocked");
      }
    }
    start();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [check]);

  function next() {
    setResult(null);
    setManual("");
    pausedRef.current = false;
  }

  const tone = result ? TONE[result.result] : null;

  return (
    <div className="mt-5">
      <div className={`relative overflow-hidden rounded-xl bg-hall ${result ? "" : "aspect-square"}`}>
        <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${camera === "on" && !result ? "" : "hidden"}`} />
        <canvas ref={canvasRef} className="hidden" />
        {camera === "on" && !result && (
          <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-white/80" aria-hidden />
        )}
        {camera !== "on" && !result && (
          <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-white/80">
            {camera === "starting" && "Starting camera…"}
            {camera === "blocked" && "The camera is blocked. Allow camera access for this site in your browser settings, then reload. You can also type the reference below."}
            {camera === "unsupported" && "This browser can't use the camera here. The camera only works on the live (https) site. Type the reference below instead."}
          </div>
        )}
        {result && tone && (
          <div className={`flex min-h-[22rem] flex-col justify-between gap-6 p-6 ${tone.box}`} role="status" aria-live="assertive">
            <div>
              <p className="text-lg font-medium opacity-90">{tone.title}</p>
              <p className="mt-1 font-display text-4xl font-extrabold leading-none">{result.message}</p>
            </div>
            {result.ticket && (
              <dl className="space-y-1 text-[15px]">
                <div><dt className="inline opacity-75">Film </dt><dd className="inline font-medium">{result.ticket.film}</dd></div>
                <div><dt className="inline opacity-75">Showing </dt><dd className="inline font-medium">{result.ticket.when}, {result.ticket.screen}</dd></div>
                <div><dt className="inline opacity-75">Seats </dt><dd className="inline font-display text-2xl font-extrabold">{result.ticket.seats.join(", ")}</dd></div>
                <div><dt className="inline opacity-75">Name </dt><dd className="inline font-medium">{result.ticket.name}</dd></div>
                <div><dt className="inline opacity-75">Ref </dt><dd className="inline font-medium">{result.ticket.ref}</dd></div>
              </dl>
            )}
          </div>
        )}
      </div>

      {result ? (
        <div className="mt-4 grid gap-2">
          {result.result === "wrong_time" && (
            <button onClick={() => check(result.code, true)} disabled={busy} className="rounded-md border-2 border-ink bg-card px-5 py-3 font-medium text-ink hover:bg-ink hover:text-white">
              Admit anyway
            </button>
          )}
          <button onClick={next} autoFocus className="rounded-md bg-ink px-5 py-4 text-lg font-medium text-white hover:bg-magenta">
            Scan next ticket
          </button>
        </div>
      ) : (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (manual.trim()) check(manual.trim());
          }}
        >
          <label className="sr-only" htmlFor="ref">Booking reference</label>
          <input
            id="ref"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Or type a reference, e.g. GC-7K2M9Q"
            autoCapitalize="characters"
            className="min-w-0 flex-1 rounded-md border border-line bg-card px-3 py-3 uppercase placeholder:normal-case"
          />
          <button disabled={busy || !manual.trim()} className="rounded-md bg-ink px-5 py-3 font-medium text-white hover:bg-magenta disabled:opacity-50">
            Check
          </button>
        </form>
      )}
    </div>
  );
}
