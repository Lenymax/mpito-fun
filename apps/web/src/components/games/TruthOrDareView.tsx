"use client";

import { DARE_PROMPTS, TRUTH_PROMPTS, pickRandom } from "@/lib/prompts";
import { Flame, CheckCircle2, SkipForward } from "lucide-react";

interface Props {
  activePlayerName: string;
  isMyTurn: boolean;
  isHost: boolean;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
  activePlayerId: string;
}

export function TruthOrDareView({
  activePlayerName,
  isMyTurn,
  isHost,
  roundData,
  onAction,
  activePlayerId,
}: Props) {
  const mode = roundData.mode as "truth" | "dare" | undefined;
  const prompt = roundData.prompt as string | undefined;

  const choose = (type: "truth" | "dare") => {
    const nextPrompt =
      type === "truth" ? pickRandom(TRUTH_PROMPTS) : pickRandom(DARE_PROMPTS);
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

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-400">
          <Flame className="h-4 w-4" /> Truth or Dare
        </span>
        <span className="text-xs text-zinc-400">
          Turn: <strong className="text-white">{activePlayerName}</strong>
        </span>
      </div>

      {!prompt ? (
        <div className="space-y-3 py-4 text-center">
          <p className="text-sm text-zinc-300">
            {isMyTurn
              ? "It's your turn! Pick your challenge:"
              : `Waiting for ${activePlayerName} to pick...`}
          </p>
          {(isMyTurn || isHost) && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => choose("truth")}
                className="rounded-xl bg-sky-600 py-3.5 text-sm font-bold text-white hover:bg-sky-500"
              >
                TRUTH
              </button>
              <button
                onClick={() => choose("dare")}
                className="rounded-xl bg-rose-600 py-3.5 text-sm font-bold text-white hover:bg-rose-500"
              >
                DARE
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-5 text-center">
            <span
              className={`mb-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                mode === "truth"
                  ? "bg-sky-500/20 text-sky-300"
                  : "bg-rose-500/20 text-rose-300"
              }`}
            >
              {mode}
            </span>
            <p className="text-base font-semibold leading-snug text-white">
              {prompt}
            </p>
          </div>

          {(isHost || isMyTurn) && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => completeTurn(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" /> Completed (+10)
              </button>
              <button
                onClick={() => completeTurn(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 py-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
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