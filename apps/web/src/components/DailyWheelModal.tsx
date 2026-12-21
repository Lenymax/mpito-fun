"use client";

import { useEffect, useState } from "react";
import { Gift, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import {
  readGuestCoinBalance,
  writeGuestCoinBalance,
} from "@/lib/guest-wallet";

const REWARDS = [10, 20, 30, 50, 75, 100];
const COOLDOWN_KEY = "mpito_daily_spin_at";
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

function getSpinUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_REALTIME_URL;
  if (configuredUrl) return new URL("/api/spin", configuredUrl).toString();
  if (typeof window !== "undefined") {
    const { hostname, protocol } = window.location;
    if (hostname.endsWith(".app.github.dev")) {
      return `https://${hostname.replace("-3000.", "-8787.")}/api/spin`;
    }
    if (
      (hostname === "localhost" || hostname === "127.0.0.1") &&
      protocol === "http:"
    ) {
      return "http://localhost:8787/api/spin";
    }
  }
  throw new Error("The daily wheel is not configured for this site.");
}

export function DailyWheelModal() {
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reward, setReward] = useState<number | null>(null);
  const [rotation, setRotation] = useState(0);
  const [wheelKey, setWheelKey] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [guestCoins, setGuestCoins] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
    if (stored > Date.now()) setCooldownUntil(stored);
    setGuestCoins(readGuestCoinBalance());
  }, []);

  const spin = async () => {
    if (busy || cooldownUntil > Date.now()) return;
    setBusy(true);
    setError(null);
    setReward(null);

    try {
      const supabase = getSupabase();
      const { data, error: sessionError } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null }, error: null };
      if (sessionError) throw sessionError;

      let nextReward: number;
      const isGuest = !data.session;
      if (data.session) {
        const response = await fetch(getSpinUrl(), {
          method: "POST",
          headers: {
            Authorization: `Bearer ${data.session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId: data.session.user.id }),
        });
        const result = (await response.json().catch(() => ({}))) as {
          reward?: number;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(
            result.error || `The wheel could not award coins (${response.status}).`
          );
        }
        if (!REWARDS.includes(result.reward || 0)) {
          throw new Error("The coin reward response was invalid.");
        }
        nextReward = result.reward!;
      } else {
        nextReward = REWARDS[Math.floor(Math.random() * REWARDS.length)];
      }

      const index = REWARDS.indexOf(nextReward);
      setRotation(360 * 6 + (360 - (index * 60 + 30)));
      setWheelKey((key) => key + 1);
      setSpinning(true);
      await new Promise((resolve) => setTimeout(resolve, 4200));
      setReward(nextReward);
      const nextCooldown = Date.now() + COOLDOWN_MS;
      localStorage.setItem(COOLDOWN_KEY, String(nextCooldown));
      setCooldownUntil(nextCooldown);
      if (isGuest) {
        const nextGuestCoins = guestCoins + nextReward;
        writeGuestCoinBalance(nextGuestCoins);
        setGuestCoins(nextGuestCoins);
      }
    } catch (spinError) {
      setError(
        spinError instanceof Error
          ? spinError.message
          : "The wheel could not spin. Try again."
      );
    } finally {
      setSpinning(false);
      setBusy(false);
    }
  };

  const coolingDown = cooldownUntil > Date.now();
  const hoursLeft = Math.ceil((cooldownUntil - Date.now()) / (60 * 60 * 1000));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-toy inline-flex w-full items-center justify-center gap-1 bg-amber-300 px-1 py-3 text-xs"
      >
        <Gift className="h-4 w-4" /> 🎁 SPIN
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-indigo-950/60 p-4"
          onClick={() => !busy && setOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Daily coin wheel"
            className="toy-card relative w-full max-w-sm p-5 text-center"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => !busy && setOpen(false)}
              className="btn-toy absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-rose-200"
              aria-label="Close daily wheel"
              disabled={busy}
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="mb-1 text-2xl font-black">Daily coin drop!</h2>
            <p className="mb-5 text-sm font-bold text-indigo-700">
              One spin, one shiny reward ✨
            </p>

            <div className="relative mx-auto mb-6 h-64 w-64">
              <span className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1 text-3xl">
                ▼
              </span>
              <div
                key={wheelKey}
                className={`absolute inset-0 rounded-full border-[10px] border-indigo-900 shadow-[0_6px_0_#21164a] ${
                  spinning ? "animate-[wheel-spin_4.2s_cubic-bezier(.12,.75,.2,1)_forwards]" : ""
                }`}
                style={{
                  background:
                    "conic-gradient(#f9a8d4 0deg 60deg,#fde68a 60deg 120deg,#86efac 120deg 180deg,#93c5fd 180deg 240deg,#c4b5fd 240deg 300deg,#fdba74 300deg 360deg)",
                  transform: spinning ? "rotate(0deg)" : `rotate(${rotation}deg)`,
                  ["--wheel-stop" as string]: `${rotation}deg`,
                }}
              >
                {REWARDS.map((amount, index) => {
                  const positions = [
                    "right-[20%] top-[20%]",
                    "right-[10%] top-1/2 -translate-y-1/2",
                    "right-[20%] bottom-[20%]",
                    "left-[20%] bottom-[20%]",
                    "left-[10%] top-1/2 -translate-y-1/2",
                    "left-[20%] top-[20%]",
                  ];
                  return (
                    <span
                      key={amount}
                      className={`absolute rounded-full border-2 border-indigo-900 bg-white/90 px-2 py-1 text-xs font-black text-indigo-950 ${positions[index]}`}
                    >
                      {amount}
                    </span>
                  );
                })}
              </div>
              <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-indigo-900 bg-white text-xl">
                🪙
              </span>
            </div>

            {reward !== null ? (
              <p className="mb-3 text-xl font-black text-emerald-700">
                🎉 You won {reward} coins!
              </p>
            ) : coolingDown ? (
              <p className="mb-3 font-bold text-indigo-700">
                Your next spin is in about {hoursLeft}h
              </p>
            ) : null}
            {error && (
              <p role="alert" className="mb-3 text-sm font-bold text-rose-700">
                {error}
              </p>
            )}
            {guestCoins > 0 && (
              <p className="mb-3 text-xs font-black text-indigo-700">
                Guest wallet: 🪙 {guestCoins}
              </p>
            )}
            <button
              type="button"
              onClick={spin}
              disabled={busy || coolingDown}
              className="btn-toy w-full bg-amber-300 px-5 py-3 text-lg disabled:opacity-60"
            >
              {busy ? "SPINNING..." : coolingDown ? "COME BACK TOMORROW" : "SPIN NOW"}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
