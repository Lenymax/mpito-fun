"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Gamepad2, Users, Sparkles, Smartphone } from "lucide-react";

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const handleCreateRoom = () => {
    const cleanName = name.trim() || "Host";
    const code = generateRoomCode();
    router.push(`/room?code=${code}&name=${encodeURIComponent(cleanName)}`);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = joinCode.trim().toUpperCase();
    if (cleanCode.length < 4) return;
    const cleanName = name.trim() || "Guest";
    router.push(
      `/room?code=${cleanCode}&name=${encodeURIComponent(cleanName)}`
    );
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-600/30">
          <Gamepad2 className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">Mpito Fun</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Hangout games for friends, groups &amp; couples
        </p>
      </div>

      <section className="mb-4 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-5 text-center">
        <div className="mb-2 flex items-center justify-center gap-2 text-violet-300">
          <Smartphone className="h-5 w-5" />
          <h2 className="font-bold">Everyone together, one phone</h2>
        </div>
        <p className="mb-4 text-sm text-zinc-400">
          Add everyone&apos;s names, then pass the phone around for rotating
          turns. No account or extra phones needed.
        </p>
        <Link
          href="/party"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3.5 font-semibold text-white transition hover:bg-violet-500 active:scale-[0.99]"
        >
          <Sparkles className="h-4 w-4" />
          Play on One Phone
        </Link>
      </section>

      <div className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Your Nickname
          </label>
          <input
            type="text"
            maxLength={20}
            placeholder="e.g. Alex"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-violet-500"
          />
        </div>

        <button
          onClick={handleCreateRoom}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-800 px-4 py-3.5 font-semibold text-white transition hover:bg-zinc-700 active:scale-[0.99]"
        >
          <Sparkles className="h-4 w-4" />
          Create Online Room
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-zinc-800" />
          <span className="mx-3 text-xs text-zinc-500">OR JOIN FRIENDS</span>
          <div className="flex-grow border-t border-zinc-800" />
        </div>

        <form onSubmit={handleJoinRoom} className="flex gap-2">
          <input
            type="text"
            maxLength={8}
            placeholder="Room code (e.g. MP42)"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm uppercase tracking-widest outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700"
          >
            <Users className="h-4 w-4" />
            Join
          </button>
        </form>
      </div>
    </main>
  );
}
