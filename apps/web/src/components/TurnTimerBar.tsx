"use client";

import { useEffect, useState } from "react";

const TURN_DURATION_MS = 30_000;

export function TurnTimerBar({ turnEndsAt }: { turnEndsAt?: number }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!turnEndsAt) return;
    let frame = 0;
    const update = () => {
      setNow(Date.now());
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [turnEndsAt]);

  if (!turnEndsAt) return null;
  const remaining = Math.max(0, turnEndsAt - now);
  const ratio = Math.min(1, remaining / TURN_DURATION_MS);
  const color =
    ratio > 0.5
      ? "bg-emerald-400"
      : ratio > 0.25
        ? "bg-amber-400"
        : "bg-rose-400";

  return (
    <div className="toy-card mb-5 flex items-center gap-3 bg-white px-4 py-3">
      <span className="shrink-0 text-lg" aria-hidden="true">
        ⏱️
      </span>
      <div
        className="h-4 flex-1 overflow-hidden rounded-full border-2 border-indigo-900 bg-indigo-100"
        role="progressbar"
        aria-label="Turn time remaining"
        aria-valuemin={0}
        aria-valuemax={30}
        aria-valuenow={Math.ceil(remaining / 1000)}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${color}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
      <span className="w-8 text-right text-sm font-black tabular-nums">
        {Math.ceil(remaining / 1000)}
      </span>
    </div>
  );
}
