"use client";

export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="shrink-0 rounded-md bg-black px-4 py-2 text-sm font-medium text-white print:hidden">
      Print
    </button>
  );
}
