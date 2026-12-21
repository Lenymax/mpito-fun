"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Gamepad2, Users, Sparkles, Smartphone } from "lucide-react";
import {
  AvatarPicker,
  getSavedAccent,
  getSavedAvatar,
  type AccentId,
} from "@/components/AvatarPicker";
import { DailyWheelModal } from "@/components/DailyWheelModal";
import { SoundEffectsToggle } from "@/components/SoundEffects";
import { TermsGateModal } from "@/components/TermsGateModal";
import { getSupabase } from "@/lib/supabase";

const QUICK_GAMES = [
  { id: "truth-or-dare", label: "Truth or Dare", emoji: "🎲" },
  { id: "spicy-truth-or-dare", label: "Truth or Dare · 18+", emoji: "🔥" },
  { id: "luna-basic", label: "Luna Basic", emoji: "🌙" },
  { id: "hint-rush", label: "Hint Rush", emoji: "💡" },
  { id: "couples-sync", label: "Couples Sync", emoji: "💞" },
  { id: "charades", label: "Image Charades", emoji: "🎭" },
];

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
  const [avatar, setAvatar] = useState("🦁");
  const [accent, setAccent] = useState<AccentId>("sunny");
  const [termsRequired, setTermsRequired] = useState(false);

  useEffect(() => {
    setAvatar(getSavedAvatar());
    setAccent(getSavedAccent());

    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;
    const checkTerms = (userId?: string) => {
      if (!userId || !active) return;
      try {
        setTermsRequired(
          localStorage.getItem("mpito_terms_accepted_v1") !== "true",
        );
      } catch {
        setTermsRequired(true);
      }
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session || session.user.is_anonymous) {
        setTermsRequired(false);
        return;
      }
      checkTerms(session.user.id);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Could not check the current Mpito Fun account.", error);
        return;
      }
      checkTerms(
        data.session?.user.is_anonymous
          ? undefined
          : data.session?.user.id,
      );
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const roomUrl = (code: string, playerName: string, game?: string) =>
    `/room?code=${encodeURIComponent(code)}&name=${encodeURIComponent(playerName)}&avatar=${encodeURIComponent(avatar)}${game ? `&game=${encodeURIComponent(game)}` : ""}`;

  const handleCreateRoom = () => {
    router.push(roomUrl(generateRoomCode(), name.trim() || "Host"));
  };

  const handleJoinRoom = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanCode = joinCode.trim().toUpperCase();
    if (cleanCode.length < 4) return;
    router.push(roomUrl(cleanCode, name.trim() || "Guest"));
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 pt-8 pb-28">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-indigo-900 bg-violet-300 text-indigo-950 shadow-[0_5px_0_#21164a]">
            <Gamepad2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight">Mpito Fun</h1>
            <p className="text-xs font-bold text-indigo-700">
              Big laughs. Tiny rules.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SoundEffectsToggle />
          <AvatarPicker
            avatar={avatar}
            accent={accent}
            onAvatarChange={setAvatar}
            onAccentChange={setAccent}
          />
        </div>
      </header>

      <section className="toy-card mb-4 bg-sky-200 p-5 text-center">
        <div className="mb-2 flex items-center justify-center gap-2">
          <Smartphone className="h-5 w-5" />
          <h2 className="font-black">Choose how to play</h2>
        </div>
        <p className="mb-4 text-sm font-semibold text-indigo-800">
          Pass one phone around or create a remote room for friends.
        </p>
        <Link
          href="/play/setup"
          className="btn-toy flex w-full items-center justify-center gap-2 bg-fuchsia-300 px-4 py-3.5"
        >
          <Sparkles className="h-4 w-4" />
          Start Game Setup
        </Link>
      </section>

      <section className="toy-card space-y-4 bg-white p-5">
        <div>
          <label
            htmlFor="nickname"
            className="mb-1.5 block text-xs font-black uppercase tracking-wider"
          >
            Your nickname
          </label>
          <input
            id="nickname"
            type="text"
            maxLength={20}
            placeholder="e.g. Alex"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="toy-input w-full"
          />
        </div>

        <button
          type="button"
          onClick={handleCreateRoom}
          className="btn-toy flex w-full items-center justify-center gap-2 bg-emerald-300 px-4 py-3.5"
        >
          <Sparkles className="h-4 w-4" />
          Create Online Room
        </button>

        <div className="flex items-center gap-3 py-1 text-[11px] font-black text-indigo-500">
          <div className="h-1 flex-1 rounded-full bg-indigo-200" />
          OR JOIN FRIENDS
          <div className="h-1 flex-1 rounded-full bg-indigo-200" />
        </div>

        <form onSubmit={handleJoinRoom} className="flex gap-2">
          <input
            type="text"
            maxLength={8}
            aria-label="Room code"
            placeholder="ROOM CODE"
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
            className="toy-input min-w-0 flex-1 uppercase tracking-widest"
          />
          <button
            type="submit"
            className="btn-toy flex items-center gap-1.5 bg-amber-300 px-4"
          >
            <Users className="h-4 w-4" />
            Join
          </button>
        </form>
      </section>

      <section className="toy-card mt-4 bg-violet-100 p-4">
        <h2 className="mb-3 text-center text-sm font-black text-indigo-950">
          Jump into a game
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {QUICK_GAMES.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() =>
                router.push(
                  roomUrl(generateRoomCode(), name.trim() || "Host", game.id),
                )
              }
              className="btn-toy flex min-h-11 items-center gap-2 bg-white px-3 py-2 text-left text-xs"
            >
              <span aria-hidden="true">{game.emoji}</span>
              <span>{game.label}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-5">
        <DailyWheelModal />
      </div>
      {termsRequired && (
        <TermsGateModal onAccepted={() => setTermsRequired(false)} />
      )}
    </main>
  );
}
