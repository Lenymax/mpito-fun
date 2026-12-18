"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Flame,
  Moon,
  RotateCcw,
  SkipForward,
  Users,
} from "lucide-react";
import {
  DARE_PROMPTS,
  LUNA_BASIC_PROMPTS,
  pickRandom,
  SPICY_DARE_PROMPTS,
  SPICY_TRUTH_PROMPTS,
  TRUTH_PROMPTS,
} from "@/lib/prompts";

interface PartyPlayer {
  id: string;
  name: string;
}

type PartyMode = "classic" | "luna-basic" | "spicy-18";
type TaskType = "truth" | "dare" | "luna";

interface Task {
  type: TaskType;
  prompt: string;
}

export default function PartyPage() {
  const [players, setPlayers] = useState<PartyPlayer[]>([]);
  const [name, setName] = useState("");
  const [gameMode, setGameMode] = useState<PartyMode>("classic");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [task, setTask] = useState<Task | null>(null);
  const [usedTasks, setUsedTasks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addPlayer = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    setPlayers((current) => [
      ...current,
      { id: crypto.randomUUID(), name: cleanName },
    ]);
    setName("");
    setError(null);
  };

  const removePlayer = (id: string) => {
    setPlayers((current) => current.filter((player) => player.id !== id));
  };

  const startGame = () => {
    if (players.length < 2) {
      setError("Add at least two players to start.");
      return;
    }
    if (gameMode === "spicy-18" && !ageConfirmed) {
      setError("Confirm that every player is 18 or older to continue.");
      return;
    }
    setCurrentIndex(0);
    setTask(null);
    setStarted(true);
    setError(null);
  };

  const drawTask = (type?: TaskType) => {
    const taskType: TaskType =
      gameMode === "luna-basic"
        ? "luna"
        : type ?? (Math.random() < 0.5 ? "truth" : "dare");
    const prompts =
      taskType === "luna"
        ? LUNA_BASIC_PROMPTS
        : gameMode === "spicy-18"
          ? taskType === "truth"
            ? SPICY_TRUTH_PROMPTS
            : SPICY_DARE_PROMPTS
          : taskType === "truth"
            ? TRUTH_PROMPTS
            : DARE_PROMPTS;
    const prefix = `${taskType}:`;
    const usedForType = usedTasks.filter((used) => used.startsWith(prefix));
    const available = prompts.filter(
      (prompt) => !usedForType.includes(`${prefix}${prompt}`)
    );
    const prompt = pickRandom(available.length > 0 ? available : prompts);

    setUsedTasks((current) => [
      ...(available.length > 0
        ? current
        : current.filter((used) => !used.startsWith(prefix))),
      `${prefix}${prompt}`,
    ]);
    setTask({ type: taskType, prompt });
  };

  const nextPlayer = () => {
    setCurrentIndex((current) => (current + 1) % players.length);
    setTask(null);
  };

  const currentPlayer = players[currentIndex];

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Home
        </Link>
        <div className="flex items-center gap-2 text-violet-300">
          <Users className="h-5 w-5" />
          <h1 className="font-bold">Pass-and-Play</h1>
        </div>
        <div className="w-16" />
      </div>

      {!started ? (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
          <h2 className="text-xl font-extrabold text-white">Add your players</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Everyone shares this phone. Add names in turn order; no account or
            second phone is needed.
          </p>

          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Game mode
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: "classic", label: "Classic" },
                { id: "luna-basic", label: "Luna Basic" },
                { id: "spicy-18", label: "Spicy 18+" },
              ] as const).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={gameMode === mode.id}
                  onClick={() => {
                    setGameMode(mode.id);
                    if (mode.id === "spicy-18") setAgeConfirmed(false);
                    setError(null);
                  }}
                  className={`min-h-11 rounded-lg border px-2 py-2 text-xs font-semibold ${
                    gameMode === mode.id
                      ? mode.id === "spicy-18"
                        ? "border-rose-500 bg-rose-500/15 text-rose-200"
                        : "border-violet-500 bg-violet-500/15 text-white"
                      : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {gameMode === "spicy-18" && (
            <div className="mt-3 space-y-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
              <p className="text-xs text-amber-300">
                Self-declared age check only. Payment and access controls are not configured.
              </p>
              <label className="flex items-start gap-2 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(event) => setAgeConfirmed(event.target.checked)}
                  className="mt-0.5 accent-rose-500"
                />
                I confirm every player is 18 or older.
              </label>
            </div>
          )}

          <form onSubmit={addPlayer} className="mt-5 flex gap-2">
            <label className="sr-only" htmlFor="party-player-name">
              Player name
            </label>
            <input
              id="party-player-name"
              type="text"
              maxLength={20}
              placeholder="Player name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white hover:bg-violet-500"
            >
              Add
            </button>
          </form>

          {error && (
            <p className="mt-3 text-sm text-rose-300" role="alert">
              {error}
            </p>
          )}

          <ol className="mt-4 space-y-2">
            {players.map((player, index) => (
              <li
                key={player.id}
                className="flex items-center justify-between rounded-xl bg-zinc-950 px-4 py-3"
              >
                <span className="text-sm text-zinc-200">
                  <span className="mr-2 text-xs text-zinc-500">{index + 1}.</span>
                  {player.name}
                </span>
                <button
                  type="button"
                  onClick={() => removePlayer(player.id)}
                  aria-label={`Remove ${player.name}`}
                  className="text-xs font-semibold text-zinc-400 hover:text-rose-300"
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={startGame}
            className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-3.5 font-bold text-white transition hover:bg-emerald-500"
          >
            Start the game ({players.length} players)
          </button>
        </section>
      ) : (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
          <div className="mb-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Player {currentIndex + 1} of {players.length}
            </p>
            <h2 className="mt-1 text-3xl font-black text-white">
              {currentPlayer?.name}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Pass the phone to {currentPlayer?.name}. Everyone else, look away
              while they read their task.
            </p>
          </div>

          {task ? (
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-5 text-center">
              <span
                className={`text-xs font-bold uppercase tracking-widest ${
                  gameMode === "spicy-18" ? "text-rose-300" : "text-violet-300"
                }`}
              >
                {gameMode === "spicy-18"
                  ? `18+ preview: ${task.type}`
                  : task.type === "luna"
                    ? "Luna Basic"
                    : task.type}
              </span>
              <p className="mt-3 text-lg font-semibold leading-relaxed text-white">
                {task.prompt}
              </p>
              <p className="mt-4 text-xs text-zinc-400">
                Anyone can pass on a task. Keep it fun and respectful.
              </p>
              {gameMode === "spicy-18" && (
                <p className="mt-2 text-xs text-amber-300">
                  Preview only; this is not paid access.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => drawTask()}
                className="w-full rounded-xl bg-amber-500 px-4 py-3.5 font-bold text-zinc-950 hover:bg-amber-400"
              >
                {gameMode === "luna-basic"
                  ? "Give me a Luna question"
                  : "Give me a random task"}
              </button>
              {gameMode !== "luna-basic" && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => drawTask("truth")}
                    className="rounded-xl bg-sky-600 px-4 py-3 font-bold text-white hover:bg-sky-500"
                  >
                    Truth
                  </button>
                  <button
                    type="button"
                    onClick={() => drawTask("dare")}
                    className="rounded-xl bg-rose-600 px-4 py-3 font-bold text-white hover:bg-rose-500"
                  >
                    Dare
                  </button>
                </div>
              )}
              {gameMode === "spicy-18" && (
                <p className="text-center text-xs text-rose-200">
                  <Flame className="mr-1 inline h-3.5 w-3.5" />
                  18+ preview. Anyone can pass on a prompt.
                </p>
              )}
              {gameMode === "luna-basic" && (
                <p className="text-center text-xs text-sky-200">
                  <Moon className="mr-1 inline h-3.5 w-3.5" />
                  Take turns answering. Anyone can pass.
                </p>
              )}
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={nextPlayer}
              className="flex items-center justify-center gap-2 rounded-xl bg-zinc-800 px-3 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-700"
            >
              <SkipForward className="h-4 w-4" />
              Pass / Next
            </button>
            <button
              type="button"
              onClick={nextPlayer}
              disabled={!task}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              Done
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setStarted(false);
              setTask(null);
              setCurrentIndex(0);
              setUsedTasks([]);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 py-2 text-xs font-semibold text-zinc-400 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Edit players / restart
          </button>
        </section>
      )}
    </main>
  );
}
