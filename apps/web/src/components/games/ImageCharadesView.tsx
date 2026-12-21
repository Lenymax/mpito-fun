"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Send, Trophy } from "lucide-react";
import { CHARADES_CARDS, type CharadesVisual } from "@/lib/charades-cards";

interface Props {
  activePlayerId: string;
  activePlayerName: string;
  myId: string;
  isHost: boolean;
  turnEndsAt?: number;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
}

export function CharadesArt({ visual }: { visual: CharadesVisual }) {
  if (visual.kind === "emoji-scene") {
    return (
      <div className="flex min-h-40 items-center justify-center gap-2 text-6xl" aria-hidden="true">
        {Array.from(visual.art).map((emoji, index) => (
          <span key={`${emoji}-${index}`} className="drop-shadow-sm">{emoji}</span>
        ))}
      </div>
    );
  }

  const common = {
    fill: "none",
    stroke: "#21164a",
    strokeWidth: 5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 120 100" className="mx-auto h-40 w-48" role="img" aria-label={`${visual.icon} illustration`}>
      {visual.icon === "paw" && (
        <g fill="#f97316" stroke="#21164a" strokeWidth="4">
          <ellipse cx="60" cy="64" rx="25" ry="19" />
          <circle cx="30" cy="35" r="11" /><circle cx="51" cy="22" r="11" />
          <circle cx="73" cy="22" r="11" /><circle cx="94" cy="35" r="11" />
        </g>
      )}
      {visual.icon === "ball" && (
        <g {...common}>
          <circle cx="60" cy="50" r="36" fill="#facc15" />
          <path d="M60 14 48 39l12 11 22-4 14 20M48 39 25 36m35 14-9 31m9-31 31 18M48 39l-23 27" />
        </g>
      )}
      {visual.icon === "briefcase" && (
        <g {...common}>
          <rect x="17" y="34" width="86" height="52" rx="9" fill="#93c5fd" />
          <path d="M43 34V22h34v12M17 53h86m-51 0v9h16v-9" />
        </g>
      )}
      {visual.icon === "home" && (
        <g {...common}>
          <path d="m15 50 45-36 45 36v39H15z" fill="#fda4af" />
          <path d="M49 89V61h22v28M28 53h15v14H28z" fill="#fff" />
        </g>
      )}
      {visual.icon === "star" && (
        <polygon points="60,10 73,39 105,42 81,63 88,94 60,78 32,94 39,63 15,42 47,39" fill="#facc15" stroke="#21164a" strokeWidth="5" strokeLinejoin="round" />
      )}
      {visual.icon === "matatu" && (
        <g {...common}>
          <rect x="11" y="31" width="98" height="48" rx="12" fill="#a7f3d0" />
          <path d="M20 43h80M30 43v18m22-18v18m22-18v18m22-18v18M27 80v8m66-8v8" />
          <circle cx="32" cy="81" r="8" fill="#facc15" /><circle cx="88" cy="81" r="8" fill="#facc15" />
        </g>
      )}
    </svg>
  );
}

export function ImageCharadesView({
  activePlayerId,
  activePlayerName,
  myId,
  isHost,
  turnEndsAt,
  roundData,
  onAction,
}: Props) {
  const [guess, setGuess] = useState("");
  const [now, setNow] = useState(Date.now());
  const cardId = roundData.cardId as string | undefined;
  const card = useMemo(
    () => CHARADES_CARDS.find((entry) => entry.id === cardId),
    [cardId],
  );
  const isActor = activePlayerId === myId;
  const solved = roundData.solved === true;
  const timeUp = roundData.timeUp === true;
  const endsAt = typeof roundData.endsAt === "number" ? roundData.endsAt : turnEndsAt;
  const secondsLeft = Math.max(0, Math.ceil(((endsAt || now) - now) / 1000));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const startTurn = () => {
    const used = (roundData.usedCardIds as string[]) || [];
    let remaining = CHARADES_CARDS.filter((entry) => !used.includes(entry.id));
    const nextUsed = remaining.length ? [...used] : [];
    if (!remaining.length) remaining = CHARADES_CARDS;
    const next = remaining[Math.floor(Math.random() * remaining.length)];
    onAction("SET_ROUND_DATA", {
      roundData: {
        cardId: next.id,
        answer: next.answer,
        category: next.category,
        difficulty: next.difficulty,
        visualType: next.visualType,
        altWords: next.altWords || [],
        actorId: activePlayerId,
        usedCardIds: [...nextUsed, next.id],
        endsAt: Date.now() + 60_000,
        solved: false,
        timeUp: false,
      },
    });
  };

  const submitGuess = (event: React.FormEvent) => {
    event.preventDefault();
    const text = guess.trim();
    if (!text || solved || timeUp) return;
    onAction("CHARADES_GUESS", { guess: text });
    setGuess("");
  };

  const nextTurn = () => {
    onAction("NEXT_TURN", {
      roundData: { usedCardIds: (roundData.usedCardIds as string[]) || [] },
    });
  };

  const timePercent = Math.min(100, (secondsLeft / 60) * 100);

  return (
    <section className="toy-card space-y-4 bg-violet-100 p-5">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-black uppercase tracking-wide text-indigo-950">
          🎭 Act It Out!
        </h2>
        <span className="rounded-full border-2 border-indigo-900 bg-white px-3 py-1 text-xs font-black text-indigo-900">
          {card?.category || (roundData.category as string) || "Mystery card"}
        </span>
      </header>

      {!cardId ? (
        <div className="rounded-2xl border-4 border-indigo-900 bg-white p-5 text-center">
          <p className="mb-3 text-5xl" aria-hidden="true">🎭❔</p>
          <p className="mb-4 text-sm font-bold text-indigo-800">
            {isActor
              ? "You are up! Start your silent acting round."
              : `${activePlayerName} is getting ready to act...`}
          </p>
          {isActor && (
            <button type="button" onClick={startTurn} className="btn-toy bg-amber-300 px-6 py-3 text-sm">
              🎬 START ACTING
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-2xl border-4 border-indigo-900 bg-white px-4 py-5 text-center shadow-[0_6px_0_#21164a] rotate-[-1deg]">
            {isActor && card ? (
              <>
                <CharadesArt visual={card.visualType} />
                <p className="mt-2 text-2xl font-black text-indigo-950">{card.answer}</p>
                <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-indigo-500">
                  Act it out — no words!
                </p>
              </>
            ) : (
              <>
                <p className="py-7 text-7xl" aria-hidden="true">🎭</p>
                <p className="text-xl font-black text-indigo-950">ACTING NOW...</p>
                <p className="mt-1 text-xs font-bold text-indigo-500">
                  Watch {activePlayerName} and guess the mystery card!
                </p>
              </>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-black text-indigo-900">
              <span>{solved ? "ROUND SOLVED!" : timeUp ? "TIME!" : "60 SECOND CHALLENGE"}</span>
              <span>{solved || timeUp ? "—" : `${secondsLeft}s`}</span>
            </div>
            <div
              className="h-4 overflow-hidden rounded-full border-2 border-indigo-900 bg-white"
              role="progressbar"
              aria-label="Time remaining"
              aria-valuemin={0}
              aria-valuemax={60}
              aria-valuenow={secondsLeft}
            >
              <div
                className={`h-full transition-[width] duration-300 ${secondsLeft <= 10 ? "bg-rose-400" : "bg-emerald-300"}`}
                style={{ width: `${solved || timeUp ? 0 : timePercent}%` }}
              />
            </div>
          </div>

          {roundData.latestGuess && !solved && (
            <p className="rounded-xl bg-amber-100 p-2 text-center text-xs font-bold text-indigo-800">
              💬 {String(roundData.latestGuess)}
            </p>
          )}

          {solved ? (
            <div className="rounded-2xl border-4 border-indigo-900 bg-emerald-200 p-3 text-center">
              <Trophy className="mx-auto mb-1 h-6 w-6 text-amber-600" />
              <p className="font-black text-emerald-950">
                {roundData.actorClaimed
                  ? "Got it from the room!"
                  : roundData.winnerName
                  ? `${String(roundData.winnerName)} guessed it!`
                  : "Great acting!"}
              </p>
              {card && <p className="text-sm font-bold text-emerald-900">{card.answer}</p>}
            </div>
          ) : isActor && !timeUp ? (
            <button
              type="button"
              onClick={() => onAction("CHARADES_ACTOR_GOT_IT")}
              className="btn-toy w-full bg-emerald-300 py-4 text-xl"
            >
              ✅ GOT IT!
            </button>
          ) : !isActor && !timeUp ? (
            <form onSubmit={submitGuess} className="flex gap-2">
              <input
                value={guess}
                onChange={(event) => setGuess(event.target.value)}
                maxLength={100}
                placeholder="Type your guess!"
                className="toy-input min-w-0 flex-1 text-sm"
                aria-label="Charades guess"
              />
              <button type="submit" disabled={!guess.trim()} className="btn-toy flex items-center gap-1 bg-amber-300 px-4">
                <Send className="h-4 w-4" /> Guess
              </button>
            </form>
          ) : (
            <p className="rounded-xl bg-rose-100 p-3 text-center text-sm font-black text-rose-900">
              ⏰ Time is up!
            </p>
          )}

          {(solved || timeUp) && (isActor || isHost) && (
            <button
              type="button"
              onClick={nextTurn}
              className="btn-toy flex w-full items-center justify-center gap-2 bg-amber-300 py-3 text-sm"
            >
              NEXT TURN <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </>
      )}
    </section>
  );
}
