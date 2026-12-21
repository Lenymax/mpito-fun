"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Smartphone, Users, Wifi } from "lucide-react";
import { AVATAR_OPTIONS } from "@/components/AvatarPicker";
import { useToast } from "@/components/ToastProvider";
import {
  PLAY_CATEGORIES,
  PLAY_SETUP_KEY,
  type PlayCategory,
  type PlayPlayer,
  type PlaySetup,
} from "@/lib/play-setup";

type PlayMode = "pass-play" | "remote";

function createPlayer(index: number): PlayPlayer {
  return {
    id: `player-${crypto.randomUUID()}`,
    name: `Player ${index + 1}`,
    avatar: AVATAR_OPTIONS[index % AVATAR_OPTIONS.length],
  };
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () =>
    chars[Math.floor(Math.random() * chars.length)],
  ).join("");
}

export default function PlaySetupPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [mode, setMode] = useState<PlayMode>("pass-play");
  const [category, setCategory] = useState<PlayCategory>("friends");
  const [players, setPlayers] = useState<PlayPlayer[]>([
    { id: "player-1", name: "Player 1", avatar: "🦁" },
    { id: "player-2", name: "Player 2", avatar: "🐼" },
  ]);
  const [spicyConsent, setSpicyConsent] = useState(false);

  const resizePlayers = (count: number) => {
    setPlayers((current) => {
      if (count < current.length) return current.slice(0, count);
      return [
        ...current,
        ...Array.from({ length: count - current.length }, (_, index) =>
          createPlayer(current.length + index),
        ),
      ];
    });
  };

  const updatePlayer = (
    id: string,
    key: "name" | "avatar",
    value: string,
  ) => {
    setPlayers((current) =>
      current.map((player) =>
        player.id === id ? { ...player, [key]: value } : player,
      ),
    );
  };

  const start = () => {
    const activePlayers =
      mode === "remote" ? players.slice(0, 1) : players;
    if (activePlayers.some((player) => !player.name.trim())) {
      showToast("Give every player a nickname first.", "error");
      return;
    }
    if (category === "spicy18" && !spicyConsent) {
      showToast("Confirm everyone is 18+ and happy to play.", "error");
      return;
    }

    if (mode === "pass-play") {
      const setup: PlaySetup = {
        mode: "pass-play",
        category,
        players: players.map((player) => ({
          ...player,
          name: player.name.trim().slice(0, 20),
        })),
        spicyConsent,
      };
      try {
        sessionStorage.setItem(PLAY_SETUP_KEY, JSON.stringify(setup));
      } catch (error) {
        showToast(
          error instanceof Error
            ? "Could not save this game setup in this browser."
            : "Could not save this game setup.",
          "error",
        );
        return;
      }
      router.push("/play");
      return;
    }

    const game =
      category === "couples"
        ? "couples-sync"
        : category === "spicy18"
          ? "spicy-truth-or-dare"
          : "truth-or-dare";
    const params = new URLSearchParams({
      code: generateRoomCode(),
      name: players[0].name.trim().slice(0, 20),
      avatar: players[0].avatar,
      game,
    });
    if (category !== "couples") params.set("deck", category);
    router.push(`/room?${params.toString()}`);
  };

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pt-6 pb-10">
      <Link
        href="/home"
        className="btn-toy mb-4 inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Home
      </Link>
      <header className="mb-5 text-center">
        <p className="text-5xl" aria-hidden="true">🎮</p>
        <h1 className="mt-2 text-3xl font-black text-indigo-950">
          Set up your game
        </h1>
        <p className="mt-1 text-sm font-bold text-indigo-700">
          Pick a way to play, then choose your crew.
        </p>
      </header>

      <section className="toy-card mb-4 bg-white p-4">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-indigo-900">
          1. Choose your mode
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={mode === "pass-play"}
            onClick={() => setMode("pass-play")}
            className={`btn-toy flex flex-col items-center justify-center gap-1 px-2 py-3 text-center text-sm ${
              mode === "pass-play" ? "bg-amber-200" : "bg-white"
            }`}
          >
            <Smartphone className="h-6 w-6" aria-hidden="true" />
            <span>Pass &amp; Play</span>
            <span className="text-[10px] font-bold">Same phone</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "remote"}
            onClick={() => setMode("remote")}
            className={`btn-toy flex flex-col items-center justify-center gap-1 px-2 py-3 text-center text-sm ${
              mode === "remote" ? "bg-sky-200" : "bg-white"
            }`}
          >
            <Wifi className="h-6 w-6" aria-hidden="true" />
            <span>Create Remote Room</span>
            <span className="text-[10px] font-bold">Play on separate phones</span>
          </button>
        </div>
      </section>

      <section className="toy-card mb-4 bg-violet-100 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-black uppercase tracking-wide text-indigo-950">
            2. {mode === "remote" ? "Choose your crew size" : "Add your players"}
          </h2>
          <span className="inline-flex items-center gap-1 text-xs font-black text-indigo-800">
            <Users className="h-4 w-4" aria-hidden="true" />
            {players.length} players
          </span>
        </div>
        <div className="mb-3 grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, index) => index + 2).map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => resizePlayers(count)}
              aria-pressed={players.length === count}
              aria-label={`${count} players`}
              className={`btn-toy flex items-center justify-center px-1 py-2 text-sm ${
                players.length === count ? "bg-amber-300" : "bg-white"
              }`}
            >
              {count}
            </button>
          ))}
        </div>

        <p className="mb-3 text-xs font-semibold text-indigo-800">
          {mode === "remote"
            ? "Player 1 is the host. Friends join with the room code and choose their own names."
            : "Set names and avatars in the order you want to take turns."}
        </p>

        <div className="space-y-2">
          {players
            .slice(0, mode === "remote" ? 1 : players.length)
            .map((player, index) => (
              <div
                key={player.id}
                className="rounded-2xl border-2 border-indigo-900 bg-white p-3"
              >
                <label
                  htmlFor={`player-name-${index}`}
                  className="mb-1 block text-[10px] font-black uppercase text-indigo-700"
                >
                  Player {index + 1}
                </label>
                <input
                  id={`player-name-${index}`}
                  value={player.name}
                  onChange={(event) =>
                    updatePlayer(player.id, "name", event.target.value)
                  }
                  maxLength={20}
                  className="toy-input w-full px-3 py-2 text-sm"
                />
                <div
                  className="mt-2 flex flex-wrap gap-1.5"
                  role="group"
                  aria-label={`Player ${index + 1} avatar`}
                >
                  {AVATAR_OPTIONS.map((avatar) => (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => updatePlayer(player.id, "avatar", avatar)}
                      aria-label={`Choose ${avatar} for ${player.name}`}
                      aria-pressed={player.avatar === avatar}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 border-indigo-900 text-xl ${
                        player.avatar === avatar ? "bg-amber-200" : "bg-white"
                      }`}
                    >
                      {avatar}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </section>

      <section className="toy-card mb-4 bg-amber-100 p-4">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-indigo-950">
          3. Choose a deck
        </h2>
        <div className="flex flex-wrap gap-2">
          {PLAY_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={category === item.id}
              onClick={() => {
                setCategory(item.id);
                if (item.id !== "spicy18") setSpicyConsent(false);
              }}
              className={`btn-toy inline-flex items-center gap-1.5 px-3 py-2 text-sm ${
                category === item.id ? item.color : "bg-white"
              }`}
            >
              <span aria-hidden="true">{item.emoji}</span>
              {item.label}
            </button>
          ))}
        </div>
        {category === "spicy18" && (
          <label className="mt-3 flex items-start gap-3 rounded-2xl border-2 border-indigo-900 bg-rose-100 p-3 text-sm font-bold text-indigo-950">
            <input
              type="checkbox"
              checked={spicyConsent}
              onChange={(event) => setSpicyConsent(event.target.checked)}
              className="mt-1 h-5 w-5 accent-rose-700"
            />
            <span>
              Everyone playing is 18+ and agrees to these playful prompts.
              Anyone can pass at any time.
            </span>
          </label>
        )}
      </section>

      <button
        type="button"
        onClick={start}
        disabled={category === "spicy18" && !spicyConsent}
        className="btn-toy flex w-full items-center justify-center gap-2 bg-emerald-300 px-4 py-4 text-base disabled:opacity-50"
      >
        {mode === "pass-play" ? "Start Pass & Play" : "Create Remote Room"}
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </main>
  );
}
