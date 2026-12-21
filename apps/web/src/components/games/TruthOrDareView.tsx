"use client";

import { useState } from "react";
import {
  DARE_PROMPTS,
  SPICY_DARE_PROMPTS,
  SPICY_TRUTH_PROMPTS,
  TRUTH_PROMPTS,
  pickRandom,
} from "@/lib/prompts";
import { Flame, CheckCircle2, SkipForward } from "lucide-react";

interface Props {
  activePlayerName: string;
  isMyTurn: boolean;
  isHost: boolean;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
  activePlayerId: string;
  isSpicy?: boolean;
}

export function TruthOrDareView({
  activePlayerName,
  isMyTurn,
  isHost,
  roundData,
  onAction,
  activePlayerId,
  isSpicy = false,
}: Props) {
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const mode = roundData.mode as "truth" | "dare" | undefined;
  const prompt = roundData.prompt as string | undefined;

  const choose = (type: "truth" | "dare") => {
    const prompts = isSpicy
      ? type === "truth"
        ? SPICY_TRUTH_PROMPTS
        : SPICY_DARE_PROMPTS
      : type === "truth"
        ? TRUTH_PROMPTS
        : DARE_PROMPTS;
    const nextPrompt = pickRandom(prompts);
    onAction("SET_ROUND_DATA", {
      roundData: { mode: type, prompt: nextPrompt },
    });
  };

  const completeTurn = (awardPoint: boolean) => {
    if (awardPoint) {
      onAction("ADD_SCORE", { playerId: activePlayerId, points: 10 });
    }
    onAction("NEXT_TURN", { roundData: {} });
  };

  if (isSpicy && !ageConfirmed) {
    return (
      <div className="toy-card space-y-4 bg-rose-100 p-5">
        <div className="flex items-center gap-2 text-rose-700">
          <Flame className="h-4 w-4" />
          <h2 className="text-sm font-bold">Spicy Truth or Dare · 18+ Preview</h2>
        </div>
        <p className="text-sm font-semibold text-indigo-900">
          Confirm you are 18 or older before viewing this flirtatious prompt set.
          Anyone can skip a prompt.
        </p>
        <p className="text-xs font-bold text-amber-800">
          Self-declared age check only. Checkout and paid-access enforcement are not configured.
        </p>
        <button
          onClick={() => setAgeConfirmed(true)}
          className="btn-toy w-full bg-rose-300 py-3 text-sm"
        >
          I am 18 or older
        </button>
      </div>
    );
  }

  return (
    <div className="toy-card space-y-4 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-700">
          <Flame className="h-4 w-4" />
          {isSpicy ? "Spicy Truth or Dare · 18+ Preview" : "Truth or Dare"}
        </span>
        <span className="text-xs font-bold text-indigo-700">
          Turn: <strong className="text-indigo-950">{activePlayerName}</strong>
        </span>
      </div>

      {!prompt ? (
        <div className="space-y-3 py-4 text-center">
          <p className="text-sm font-semibold text-indigo-800">
            {isMyTurn
              ? "It's your turn! Pick your challenge:"
              : `Waiting for ${activePlayerName} to pick...`}
          </p>
          {(isMyTurn || isHost) && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => choose("truth")}
                className="btn-toy bg-sky-300 py-3.5 text-sm"
              >
                TRUTH
              </button>
              <button
                onClick={() => choose("dare")}
                className="btn-toy bg-rose-300 py-3.5 text-sm"
              >
                DARE
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border-4 border-indigo-900 bg-amber-50 p-5 text-center shadow-[0_4px_0_#21164a]">
            <span
              className={`mb-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                mode === "truth"
                  ? "bg-sky-200 text-sky-900"
                  : "bg-rose-200 text-rose-900"
              }`}
            >
              {mode}
            </span>
            <p className="text-base font-bold leading-snug text-indigo-950">
              {prompt}
            </p>
          </div>

          {(isHost || isMyTurn) && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => completeTurn(true)}
                className="btn-toy flex items-center justify-center gap-1.5 bg-emerald-300 py-3 text-xs"
              >
                <CheckCircle2 className="h-4 w-4" /> Completed (+10)
              </button>
              <button
                onClick={() => completeTurn(false)}
                className="btn-toy flex items-center justify-center gap-1.5 bg-slate-200 py-3 text-xs"
              >
                <SkipForward className="h-4 w-4" /> Skip Turn
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}