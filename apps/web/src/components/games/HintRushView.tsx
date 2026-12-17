"use client";

import { useState } from "react";
import { HINT_WORDS, pickRandom } from "@/lib/prompts";
import { Lightbulb, Send, Trophy, ArrowRight } from "lucide-react";

interface Props {
  activePlayerName: string;
  isClueGiver: boolean;
  isHost: boolean;
  myId: string;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
}

export function HintRushView({
  activePlayerName,
  isClueGiver,
  isHost,
  myId,
  roundData,
  onAction,
}: Props) {
  const [input, setInput] = useState("");
  const secretWord = roundData.word as string | undefined;
  const category = roundData.category as string | undefined;
  const hints = (roundData.hints as string[]) || [];
  const winnerName = roundData.winnerName as string | undefined;

  const startRound = () => {
    const pick = pickRandom(HINT_WORDS);
    onAction("SET_ROUND_DATA", {
      roundData: {
        word: pick.word,
        category: pick.category,
        hints: [],
        winnerName: "",
      },
    });
  };

  const sendHint = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    onAction("SET_ROUND_DATA", { roundData: { hints: [...hints, text] } });
    setInput("");
  };

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const guess = input.trim().toUpperCase();
    if (!guess || !secretWord) return;
    if (guess === secretWord.toUpperCase()) {
      onAction("ADD_SCORE", { playerId: myId, points: 20 });
      onAction("SET_ROUND_DATA", { roundData: { winnerName: "Someone" } });
    }
    setInput("");
  };

  const nextRound = () => {
    const pick = pickRandom(HINT_WORDS);
    onAction("NEXT_TURN", {
      roundData: {
        word: pick.word,
        category: pick.category,
        hints: [],
        winnerName: "",
      },
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
          <Lightbulb className="h-4 w-4" /> Hint Rush
        </span>
        <span className="text-xs text-zinc-400">
          Clue Giver: <strong className="text-white">{activePlayerName}</strong>
        </span>
      </div>

      {!secretWord ? (
        <div className="py-5 text-center">
          <p className="mb-3 text-sm text-zinc-300">
            One player gives hints without saying the word. First correct guess wins +20 pts!
          </p>
          {(isHost || isClueGiver) && (
            <button
              onClick={startRound}
              className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-amber-400"
            >
              Start Hint Rush Round
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Category: {category}
            </span>
            <p className="mt-1 text-xl font-black tracking-widest text-amber-300">
              {isClueGiver || winnerName ? secretWord : "• • • • •"}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase text-zinc-500">
              Hints ({hints.length})
            </p>
            {hints.length === 0 ? (
              <p className="text-xs text-zinc-500">No hints yet...</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {hints.map((h, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>

          {winnerName ? (
            <div className="rounded-xl bg-emerald-500/15 p-3 text-center text-sm font-semibold text-emerald-300">
              <Trophy className="mx-auto mb-1 h-5 w-5" />
              Word guessed! (+20 pts awarded)
              {(isHost || isClueGiver) && (
                <button
                  onClick={nextRound}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-zinc-950"
                >
                  Next Round <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <form
              onSubmit={isClueGiver ? sendHint : submitGuess}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder={
                  isClueGiver ? "Give a hint..." : "Type your guess..."
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="flex items-center gap-1 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400"
              >
                <Send className="h-4 w-4" />
                {isClueGiver ? "Hint" : "Guess"}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}