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
    <div className="toy-card space-y-4 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-pink-700">
          <Heart className="h-4 w-4" /> Couples Sync
        </span>
        <span className="text-xs font-bold text-indigo-700">
          {answeredCount}/{players.length} locked in
        </span>
      </div>

      {!prompt ? (
        <div className="py-5 text-center">
          <p className="mb-3 text-sm font-semibold text-indigo-800">
            Answer privately at the same time, then reveal to see if you match!
          </p>
          {isHost && (
            <button
              onClick={startRound}
              className="btn-toy bg-pink-300 px-5 py-3 text-sm"
            >
              Start First Question
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-2xl border-4 border-indigo-900 bg-pink-50 p-4 text-center shadow-[0_4px_0_#21164a]">
            <p className="text-base font-bold text-indigo-950">{prompt}</p>
          </div>

          {!revealed && !myAnswer && (
            <form onSubmit={submit} className="flex gap-2">
              <input
                type="text"
                maxLength={100}
                placeholder="Type your secret answer..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="toy-input min-w-0 flex-1 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="btn-toy bg-pink-300 px-4 py-2.5 text-sm"
              >
                Lock
              </button>
            </form>
          )}

          {!revealed && myAnswer && (
            <p className="text-center text-xs font-bold text-emerald-700">
              Your answer is locked in! Waiting to reveal...
            </p>
          )}

          {revealed && (
            <div className="space-y-2">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-2xl border-4 border-indigo-900 bg-amber-50 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-bold text-indigo-700">{p.name}</span>
                  <span className="font-bold text-pink-700">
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
                  className="btn-toy flex flex-1 items-center justify-center gap-1.5 bg-emerald-300 py-3 text-xs"
                >
                  <Eye className="h-4 w-4" /> Reveal Answers
                </button>
              ) : (
                <button
                  onClick={startRound}
                  className="btn-toy flex flex-1 items-center justify-center gap-1.5 bg-pink-300 py-3 text-xs"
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