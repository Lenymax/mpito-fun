"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Moon,
  RotateCcw,
  Send,
  SkipForward,
  Trophy,
  Users,
} from "lucide-react";
import { TruthOrDareView } from "@/components/games/TruthOrDareView";
import { CharadesArt } from "@/components/games/ImageCharadesView";
import { CHARADES_CARDS, matchesCharadesGuess } from "@/lib/charades-cards";
import { LUNA_BASIC_PROMPTS, pickRandom } from "@/lib/prompts";

interface PartyPlayer {
  id: string;
  name: string;
  score: number;
}

type PartyMode = "truth-or-dare" | "spicy-18" | "luna-basic" | "charades";
type TaskType = "luna";
type CharadesPhase = "ready" | "reveal" | "acting" | "solved" | "timeup";

interface Task {
  type: TaskType;
  prompt: string;
}

export default function PartyPage() {
  const [players, setPlayers] = useState<PartyPlayer[]>([]);
  const [name, setName] = useState("");
  const [gameMode, setGameMode] = useState<PartyMode>("truth-or-dare");
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [task, setTask] = useState<Task | null>(null);
  const [usedTasks, setUsedTasks] = useState<string[]>([]);
  const [truthOrDareRoundData, setTruthOrDareRoundData] =
    useState<Record<string, unknown>>({});
  const [charadesPhase, setCharadesPhase] = useState<CharadesPhase>("ready");
  const [charadesCardId, setCharadesCardId] = useState<string | null>(null);
  const [usedCharadesCardIds, setUsedCharadesCardIds] = useState<string[]>([]);
  const [charadesEndsAt, setCharadesEndsAt] = useState<number | null>(null);
  const [charadesNow, setCharadesNow] = useState(Date.now());
  const [charadesGuess, setCharadesGuess] = useState("");
  const [selectedGuesserId, setSelectedGuesserId] = useState("");
  const [lastGuess, setLastGuess] = useState("");
  const [charadesWinner, setCharadesWinner] = useState("");
  const [error, setError] = useState<string | null>(null);

  const addPlayer = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    setPlayers((current) => [
      ...current,
      { id: crypto.randomUUID(), name: cleanName, score: 0 },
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
    setCurrentIndex(0);
    setTask(null);
    setTruthOrDareRoundData({});
    setCharadesPhase("ready");
    setCharadesCardId(null);
    setUsedCharadesCardIds([]);
    setStarted(true);
    setError(null);
  };

  const drawTask = () => {
    const taskType: TaskType = "luna";
    const prompts = LUNA_BASIC_PROMPTS;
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
  const activeCharadesCard = CHARADES_CARDS.find(
    (card) => card.id === charadesCardId,
  );
  const charadesSecondsLeft = charadesEndsAt
    ? Math.max(0, Math.ceil((charadesEndsAt - charadesNow) / 1000))
    : 60;

  useEffect(() => {
    if (!started || gameMode !== "charades" || charadesPhase !== "acting") {
      return;
    }
    const timer = window.setInterval(() => setCharadesNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [started, gameMode, charadesPhase]);

  useEffect(() => {
    if (
      charadesPhase !== "acting" ||
      !charadesEndsAt ||
      charadesEndsAt > Date.now()
    ) {
      return;
    }
    setCharadesPhase("timeup");
  }, [charadesEndsAt, charadesNow, charadesPhase]);

  const handleTruthOrDareAction = (
    type: string,
    payload: Record<string, unknown> = {},
  ) => {
    if (type === "SET_ROUND_DATA") {
      const patch = payload.roundData as Record<string, unknown> | undefined;
      if (patch) {
        setTruthOrDareRoundData((current) => ({ ...current, ...patch }));
      }
    } else if (type === "ADD_SCORE") {
      const playerId = payload.playerId as string;
      const points = Number(payload.points || 0);
      setPlayers((current) =>
        current.map((player) =>
          player.id === playerId
            ? { ...player, score: player.score + points }
            : player,
        ),
      );
    } else if (type === "NEXT_TURN") {
      setCurrentIndex((current) => (current + 1) % players.length);
      setTask(null);
      setTruthOrDareRoundData(
        (payload.roundData as Record<string, unknown> | undefined) || {},
      );
    }
  };

  const startCharadesTurn = () => {
    let remaining = CHARADES_CARDS.filter(
      (card) => !usedCharadesCardIds.includes(card.id),
    );
    const nextUsed = remaining.length ? [...usedCharadesCardIds] : [];
    if (!remaining.length) remaining = CHARADES_CARDS;
    const card = pickRandom(remaining);
    setUsedCharadesCardIds([...nextUsed, card.id]);
    setCharadesCardId(card.id);
    setCharadesPhase("reveal");
    setCharadesEndsAt(null);
    setCharadesGuess("");
    setLastGuess("");
    setCharadesWinner("");
    setSelectedGuesserId(players.find((player) => player.id !== currentPlayer?.id)?.id || "");
  };

  const beginCharadesActing = () => {
    setCharadesNow(Date.now());
    setCharadesEndsAt(Date.now() + 60_000);
    setCharadesPhase("acting");
  };

  const submitCharadesGuess = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const answer = charadesGuess.trim();
    if (!answer || !activeCharadesCard || charadesPhase !== "acting") return;
    if (charadesEndsAt && Date.now() >= charadesEndsAt) {
      setCharadesPhase("timeup");
      return;
    }
    setCharadesGuess("");
    const acceptedAnswers = [
      activeCharadesCard.answer,
      ...(activeCharadesCard.altWords || []),
    ];
    if (
      selectedGuesserId !== currentPlayer?.id &&
      matchesCharadesGuess(answer, acceptedAnswers)
    ) {
      const guesser = players.find((player) => player.id === selectedGuesserId);
      setPlayers((current) =>
        current.map((player) =>
          player.id === currentPlayer?.id
            ? { ...player, score: player.score + 10 }
            : player.id === selectedGuesserId
              ? { ...player, score: player.score + 20 }
              : player,
        ),
      );
      setCharadesWinner(guesser?.name || "A player");
      setCharadesPhase("solved");
    } else {
      setLastGuess(answer);
    }
  };

  const actorGotIt = () => {
    if (!currentPlayer || charadesPhase !== "acting") return;
    if (charadesEndsAt && Date.now() >= charadesEndsAt) {
      setCharadesPhase("timeup");
      return;
    }
    setPlayers((current) =>
      current.map((player) =>
        player.id === currentPlayer.id
          ? { ...player, score: player.score + 10 }
          : player,
      ),
    );
    setCharadesWinner("The spoken answer");
    setCharadesPhase("solved");
  };

  const nextCharadesPlayer = () => {
    setCurrentIndex((current) => (current + 1) % players.length);
    setCharadesPhase("ready");
    setCharadesCardId(null);
    setCharadesEndsAt(null);
    setCharadesGuess("");
    setLastGuess("");
    setCharadesWinner("");
  };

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
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: "truth-or-dare", label: "Truth or Dare" },
                { id: "spicy-18", label: "Spicy 18+" },
                { id: "luna-basic", label: "Luna Basic" },
                { id: "charades", label: "Image Charades" },
              ] as const).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={gameMode === mode.id}
                  onClick={() => {
                    setGameMode(mode.id);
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
                <span className="mr-3 text-xs font-bold text-amber-300">
                  {player.score} pts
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
              {gameMode === "charades"
                ? "You are acting this turn. Keep the card hidden from everyone else."
                : `Pass the phone to ${currentPlayer?.name}. Everyone else, look away while they read.`}
            </p>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-2">
            {players.map((player) => (
              <div key={player.id} className="rounded-xl bg-zinc-950 px-3 py-2 text-xs">
                <span className="font-bold text-zinc-200">{player.name}</span>
                <span className="float-right font-black text-amber-300">{player.score} pts</span>
              </div>
            ))}
          </div>

          {gameMode === "truth-or-dare" || gameMode === "spicy-18" ? (
            <TruthOrDareView
              activePlayerId={currentPlayer?.id || ""}
              activePlayerName={currentPlayer?.name || "Player"}
              isMyTurn
              isHost
              roundData={truthOrDareRoundData}
              onAction={handleTruthOrDareAction}
              isSpicy={gameMode === "spicy-18"}
            />
          ) : gameMode === "charades" ? (
            <section className="toy-card space-y-4 bg-violet-100 p-4">
              <header className="flex items-center justify-between gap-2">
                <h3 className="font-black uppercase text-indigo-950">🎭 Act It Out!</h3>
                <span className="rounded-full border-2 border-indigo-900 bg-white px-3 py-1 text-xs font-black text-indigo-900">
                  {activeCharadesCard?.category || "Mystery card"}
                </span>
              </header>

              {charadesPhase === "ready" && (
                <div className="rounded-2xl border-4 border-indigo-900 bg-white p-5 text-center">
                  <p className="mb-2 text-5xl" aria-hidden="true">🎭❔</p>
                  <p className="mb-4 text-sm font-bold text-indigo-800">
                    Draw a card, peek privately, then hide it before acting.
                  </p>
                  <button
                    type="button"
                    onClick={startCharadesTurn}
                    className="btn-toy w-full bg-amber-300 py-3 text-sm"
                  >
                    🎬 DRAW MY CARD
                  </button>
                </div>
              )}

              {charadesPhase === "reveal" && activeCharadesCard && (
                <div className="space-y-3">
                  <div className="rotate-[-1deg] rounded-2xl border-4 border-indigo-900 bg-white p-4 text-center shadow-[0_6px_0_#21164a]">
                    <CharadesArt visual={activeCharadesCard.visualType} />
                    <p className="mt-2 text-xl font-black text-indigo-950">
                      {activeCharadesCard.answer}
                    </p>
                    <p className="mt-1 text-[10px] font-black uppercase text-indigo-500">
                      Actor only — let everyone else look away!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={beginCharadesActing}
                    className="btn-toy w-full bg-emerald-300 py-3 text-sm"
                  >
                    🙈 HIDE CARD & START 60s
                  </button>
                  <button
                    type="button"
                    onClick={nextCharadesPlayer}
                    className="btn-toy w-full bg-slate-200 py-2.5 text-xs"
                  >
                    Pass this card — no penalty
                  </button>
                </div>
              )}

              {charadesPhase === "acting" && activeCharadesCard && (
                <div className="space-y-3">
                  <div className="rotate-[-1deg] rounded-2xl border-4 border-indigo-900 bg-white p-5 text-center shadow-[0_6px_0_#21164a]">
                    <p className="py-4 text-6xl" aria-hidden="true">🎭</p>
                    <p className="text-xl font-black text-indigo-950">ACTING NOW...</p>
                    <p className="mt-1 text-xs font-bold text-indigo-500">
                      Category: {activeCharadesCard.category}
                    </p>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-black text-indigo-900">
                      <span>60 SECOND CHALLENGE</span>
                      <span>{charadesSecondsLeft}s</span>
                    </div>
                    <div
                      className="h-4 overflow-hidden rounded-full border-2 border-indigo-900 bg-white"
                      role="progressbar"
                      aria-label="Time remaining"
                      aria-valuemin={0}
                      aria-valuemax={60}
                      aria-valuenow={charadesSecondsLeft}
                    >
                      <div
                        className={`h-full transition-[width] ${charadesSecondsLeft <= 10 ? "bg-rose-400" : "bg-emerald-300"}`}
                        style={{ width: `${(charadesSecondsLeft / 60) * 100}%` }}
                      />
                    </div>
                  </div>
                  <form onSubmit={submitCharadesGuess} className="space-y-2">
                    <label className="block text-xs font-black text-indigo-900" htmlFor="party-charades-guesser">
                      Who guessed it?
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="party-charades-guesser"
                        value={selectedGuesserId}
                        onChange={(event) => setSelectedGuesserId(event.target.value)}
                        className="toy-input min-w-0 flex-1 px-2 py-2 text-xs"
                      >
                        {players
                          .filter((player) => player.id !== currentPlayer?.id)
                          .map((player) => (
                            <option key={player.id} value={player.id}>{player.name}</option>
                          ))}
                      </select>
                      <input
                        value={charadesGuess}
                        onChange={(event) => setCharadesGuess(event.target.value)}
                        maxLength={100}
                        placeholder="Type their guess..."
                        aria-label="Charades guess"
                        className="toy-input min-w-0 flex-1 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={!charadesGuess.trim()}
                        className="btn-toy bg-amber-300 px-3"
                        aria-label="Submit guess"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </form>
                  {lastGuess && (
                    <p className="rounded-xl bg-amber-100 p-2 text-center text-xs font-bold text-indigo-800">
                      💬 “{lastGuess}” — not quite!
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={actorGotIt}
                    className="btn-toy w-full bg-emerald-300 py-3 text-lg"
                  >
                    ✅ GOT IT!
                  </button>
                  <button
                    type="button"
                    onClick={nextCharadesPlayer}
                    className="btn-toy w-full bg-slate-200 py-2.5 text-xs"
                  >
                    <SkipForward className="mr-1 inline h-4 w-4" />
                    Pass / Next Player
                  </button>
                </div>
              )}

              {(charadesPhase === "solved" || charadesPhase === "timeup") && (
                <div className="space-y-3 rounded-2xl border-4 border-indigo-900 bg-emerald-100 p-4 text-center">
                  <Trophy className="mx-auto h-7 w-7 text-amber-600" />
                  <p className="font-black text-emerald-950">
                    {charadesPhase === "timeup"
                      ? "⏰ Time is up!"
                      : charadesWinner === "The spoken answer"
                        ? "Got it from the room!"
                        : `${charadesWinner} guessed it!`}
                  </p>
                  {activeCharadesCard && (
                    <>
                      <CharadesArt visual={activeCharadesCard.visualType} />
                      <p className="font-bold text-emerald-900">{activeCharadesCard.answer}</p>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={nextCharadesPlayer}
                    className="btn-toy flex w-full items-center justify-center gap-2 bg-amber-300 py-3 text-sm"
                  >
                    NEXT TURN <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </section>
          ) : task ? (
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-5 text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-violet-300">
                Luna Basic
              </span>
              <p className="mt-3 text-lg font-semibold leading-relaxed text-white">
                {task.prompt}
              </p>
              <p className="mt-4 text-xs text-zinc-400">
                Anyone can pass on a task. Keep it fun and respectful.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <button
                type="button"
                onClick={drawTask}
                className="w-full rounded-xl bg-amber-500 px-4 py-3.5 font-bold text-zinc-950 hover:bg-amber-400"
              >
                Give me a Luna question
              </button>
              <p className="text-xs text-sky-200">
                <Moon className="mr-1 inline h-3.5 w-3.5" />
                Take turns answering. Anyone can pass.
              </p>
            </div>
          )}

          {gameMode === "luna-basic" && (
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
          )}

          <button
            type="button"
            onClick={() => {
              setStarted(false);
              setTask(null);
              setCurrentIndex(0);
              setUsedTasks([]);
              setTruthOrDareRoundData({});
              setPlayers((current) =>
                current.map((player) => ({ ...player, score: 0 })),
              );
              setCharadesPhase("ready");
              setCharadesCardId(null);
              setUsedCharadesCardIds([]);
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
