"use client";

import { Moon, SkipForward } from "lucide-react";
import { LUNA_BASIC_PROMPTS, pickRandom } from "@/lib/prompts";

interface Props {
  activePlayerName: string;
  isHost: boolean;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
}

export function LunaBasicView({
  activePlayerName,
  isHost,
  roundData,
  onAction,
}: Props) {
  const prompt = roundData.prompt as string | undefined;

  const nextQuestion = () => {
    onAction("NEXT_TURN", {
      roundData: { prompt: pickRandom(LUNA_BASIC_PROMPTS) },
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
          <Moon className="h-4 w-4" /> Luna Basic
        </span>
        <span className="text-xs text-zinc-400">
          Turn: <strong className="text-white">{activePlayerName}</strong>
        </span>
      </div>

      {!prompt ? (
        <div className="py-4 text-center">
          <p className="mb-3 text-sm text-zinc-300">
            Take turns answering light questions. Anyone can pass.
          </p>
          {isHost && (
            <button
              onClick={nextQuestion}
              className="rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white hover:bg-sky-500"
            >
              Start Luna Basic
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-5 text-center">
            <p className="text-base font-semibold leading-snug text-white">
              {prompt}
            </p>
          </div>
          {isHost && (
            <button
              onClick={nextQuestion}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-700 py-3 text-xs font-bold text-white hover:bg-sky-600"
            >
              <SkipForward className="h-4 w-4" /> Next player and question
            </button>
          )}
        </>
      )}
    </div>
  );
}