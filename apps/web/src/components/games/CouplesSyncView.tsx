"use client";

import { useState } from "react";
import { COUPLES_PROMPTS, pickRandom } from "@/lib/prompts";
import { Heart, Eye, RefreshCw } from "lucide-react";

interface Player {
  id: string;
  name: string;
}

interface Props {
  players: Player[];
  myId: string;
  isHost: boolean;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
}

export function CouplesSyncView({
  players,
  myId,
  isHost,
  roundData,
  onAction,
}: Props) {
  const [draft, setDraft] = useState("");
  const prompt = roundData.prompt as string | undefined;
  const revealed = Boolean(roundData.revealed);
  const answers = (roundData.answers as Record<string, string>) || {};
  const myAnswer = answers[myId];
  const answeredCount = Object.keys(answers).length;

  const startRound = () => {
    setDraft("");
    onAction("SET_ROUND_DATA", {
      roundData: {
        prompt: pickRandom(COUPLES_PROMPTS),
        answers: {},
        revealed: false,
      },
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAction("SUBMIT_ANSWER", { answer: draft.trim() });
    setDraft("");
  };

  const reveal = () => {
    onAction("SET_ROUND_DATA", { roundData: { revealed: true } });
    // Award bonus points if answers match (case-insensitive)
    const vals = Object.values(answers).map((a) => a.toLowerCase().trim());
    if (vals.length >= 2 && new Set(vals).size === 1) {
      for (const p of players) {
        onAction("ADD_SCORE", { playerId: p.id, points: 15 });
      }
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pink-400">
          <Heart className="h-4 w-4" /> Couples Sync
        </span>
        <span className="text-xs text-zinc-400">
          {answeredCount}/{players.length} locked in
        </span>
      </div>

      {!prompt ? (
        <div className="py-5 text-center">
          <p className="mb-3 text-sm text-zinc-300">
            Answer privately at the same time, then reveal to see if you match!
          </p>
          {isHost && (
            <button
              onClick={startRound}
              className="rounded-xl bg-pink-600 px-5 py-3 text-sm font-bold text-white hover:bg-pink-500"
            >
              Start First Question
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-center">
            <p className="text-base font-semibold text-white">{prompt}</p>
          </div>

          {!revealed && !myAnswer && (
            <form onSubmit={submit} className="flex gap-2">
              <input
                type="text"
                maxLength={100}
                placeholder="Type your secret answer..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
              <button
                type="submit"
                className="rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-pink-500"
              >
                Lock
              </button>
            </form>
          )}

          {!revealed && myAnswer && (
            <p className="text-center text-xs text-emerald-400">
              Your answer is locked in! Waiting to reveal...
            </p>
          )}

          {revealed && (
            <div className="space-y-2">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm"
                >
                  <span className="text-zinc-400">{p.name}</span>
                  <span className="font-semibold text-pink-300">
                    {answers[p.id] || "—"}
                  </span>
                </div>
              ))}
            </div>
          )}

          {isHost && (
            <div className="flex gap-2 pt-1">
              {!revealed ? (
                <button
                  onClick={reveal}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Eye className="h-4 w-4" /> Reveal Answers
                </button>
              ) : (
                <button
                  onClick={startRound}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-pink-600 py-3 text-xs font-bold text-white hover:bg-pink-500"
                >
                  <RefreshCw className="h-4 w-4" /> Next Question
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}