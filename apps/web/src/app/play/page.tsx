"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, SkipForward, X } from "lucide-react";
import { useSettings } from "@/lib/settings";
import { useToast } from "@/components/ToastProvider";
import { COUPLES_DEEP_DIVE_CARDS } from "@/lib/couples-deep-dive";
import { loadDeck, type DeckId } from "@/lib/tod-decks";
import {
  isPlaySetup,
  PLAY_CATEGORIES,
  PLAY_SETUP_KEY,
  type PlayCategory,
  type PlaySetup,
} from "@/lib/play-setup";

interface PlayCard {
  id: string;
  type: "truth" | "dare";
  text: string;
}

function categoryLabel(category: PlayCategory) {
  return PLAY_CATEGORIES.find((item) => item.id === category)?.label ?? "Game";
}

function categoryDeck(category: PlayCategory): DeckId | null {
  return category === "couples" ? null : category;
}

export default function PlayPage() {
  const router = useRouter();
  const { settings, vibrate } = useSettings();
  const { showToast } = useToast();
  const [setup, setSetup] = useState<PlaySetup | null>(null);
  const [cards, setCards] = useState<PlayCard[]>([]);
  const [usedCardIds, setUsedCardIds] = useState<string[]>([]);
  const [currentCard, setCurrentCard] = useState<PlayCard | null>(null);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [reloadSetup, setReloadSetup] = useState(false);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const stored = sessionStorage.getItem(PLAY_SETUP_KEY);
        const parsed: unknown = stored ? JSON.parse(stored) : null;
        if (!isPlaySetup(parsed)) {
          setReloadSetup(true);
          setLoading(false);
          return;
        }
        setSetup(parsed);

        const deckId = categoryDeck(parsed.category);
        const deckCards: PlayCard[] = deckId
          ? await loadDeck(deckId).then((deck) => [
              ...deck.truths.map((card) => ({
                ...card,
                type: "truth" as const,
              })),
              ...deck.dares.map((card) => ({
                ...card,
                type: "dare" as const,
              })),
            ])
          : COUPLES_DEEP_DIVE_CARDS;
        if (!deckCards.length) throw new Error("This deck has no cards yet.");
        if (!active) return;

        const firstCard =
          deckCards[Math.floor(Math.random() * deckCards.length)];
        setCards(deckCards);
        setUsedCardIds([firstCard.id]);
        setCurrentCard(firstCard);
      } catch (error) {
        if (!active) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "This deck could not be loaded. Please try again.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, []);

  const drawAnother = useCallback(() => {
    if (!cards.length) return;
    const available = cards.filter((card) => !usedCardIds.includes(card.id));
    const resetPool = cards.filter((card) => card.id !== currentCard?.id);
    const pool = available.length ? available : resetPool.length ? resetPool : cards;
    const nextCard = pool[Math.floor(Math.random() * pool.length)];
    setUsedCardIds(
      available.length ? [...usedCardIds, nextCard.id] : [nextCard.id],
    );
    setCurrentCard(nextCard);
    setRevealed(false);
  }, [cards, currentCard, usedCardIds]);

  const revealCard = () => {
    setRevealed(true);
    vibrate();
    showToast("Card revealed. Keep it secret if you need to!");
  };

  const hideCard = () => {
    setRevealed(false);
    vibrate();
    showToast("Card hidden. Pass the phone when you’re ready.", "info");
  };

  const skipCard = () => {
    drawAnother();
    vibrate();
    showToast("No penalty — here’s another card.", "info");
  };

  const completeTurn = () => {
    if (!setup || !revealed) return;
    const nextIndex = (currentPlayerIndex + 1) % setup.players.length;
    setCurrentPlayerIndex(nextIndex);
    drawAnother();
    vibrate();
    showToast(`Nice! Up next: ${setup.players[nextIndex].name}.`);
  };

  const leaveGame = () => {
    setConfirmExit(false);
    router.push("/home");
  };

  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-md px-5 py-5">
        <Link
          href="/home"
          className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Home
        </Link>
        <p className="mt-8 text-center text-lg font-black text-indigo-950">
          Shuffling your cards… 🃏
        </p>
      </main>
    );
  }

  if (reloadSetup || !setup) {
    return (
      <main className="mx-auto min-h-screen max-w-md px-5 py-5">
        <Link
          href="/home"
          className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Home
        </Link>
        <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <section className="toy-card space-y-4 bg-white p-6">
          <p className="text-5xl" aria-hidden="true">🃏</p>
          <h1 className="text-2xl font-black text-indigo-950">
            Set up your game first
          </h1>
          <p className="text-sm font-bold text-indigo-700">
            Choose a mode, crew, and deck to deal your first card.
          </p>
          <Link
            href="/play/setup"
            className="btn-toy flex w-full items-center justify-center bg-amber-300 px-4 py-3"
          >
            Go to game setup
          </Link>
        </section>
        </div>
      </main>
    );
  }

  const currentPlayer = setup.players[currentPlayerIndex];
  const animationClass =
    settings.cardAnimation === "flip"
      ? "animate-[play-card-flip_450ms_ease-out]"
      : settings.cardAnimation === "slide"
        ? "animate-[play-card-slide_300ms_ease-out]"
        : "";

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pt-6 pb-10">
      <header className="mb-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setConfirmExit(true)}
          className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Home
        </button>
        <span className="rounded-full border-2 border-indigo-900 bg-violet-200 px-3 py-1 text-xs font-black text-indigo-950">
          {categoryLabel(setup.category)}
        </span>
      </header>

      <section className="toy-card mb-4 bg-sky-100 p-4 text-center">
        <p className="text-xs font-black uppercase tracking-wide text-indigo-700">
          Player {currentPlayerIndex + 1} of {setup.players.length}
        </p>
        <h1 className="mt-1 text-2xl font-black text-indigo-950">
          <span aria-hidden="true">{currentPlayer.avatar}</span>{" "}
          {currentPlayer.name}
        </h1>
        <p className="mt-1 text-xs font-bold text-indigo-800">
          {revealed
            ? "Your turn — read it, then hide the card before passing."
            : "Pass the phone to this player before revealing."}
        </p>
      </section>

      {loadError ? (
        <section role="alert" className="toy-card bg-rose-100 p-5 text-center">
          <p className="font-black text-rose-950">{loadError}</p>
          <Link
            href="/play/setup"
            className="btn-toy mt-4 inline-flex items-center justify-center bg-white px-4 py-3"
          >
            Back to setup
          </Link>
        </section>
      ) : (
        <>
          <section
            className="toy-card mb-4 flex min-h-[300px] flex-col items-center justify-center bg-amber-100 p-6 text-center"
            aria-live="polite"
          >
            {currentCard ? (
              <div
                key={`${currentCard.id}-${revealed}`}
                className={`w-full ${animationClass}`}
              >
                {revealed ? (
                  <>
                    <p className="mb-3 text-xs font-black uppercase tracking-widest text-indigo-700">
                      {setup.category === "couples"
                        ? "Couples card"
                        : currentCard.type}
                    </p>
                    <p className="text-2xl" aria-hidden="true">
                      {currentCard.type === "dare" ? "⚡" : "💭"}
                    </p>
                    <p className="mt-3 text-xl font-black leading-snug text-indigo-950">
                      {currentCard.text}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-7xl" aria-hidden="true">🎴</p>
                    <p className="mt-4 text-xl font-black text-indigo-950">
                      Your card is ready!
                    </p>
                    <p className="mt-1 text-sm font-bold text-indigo-700">
                      Only the current player should look.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <p className="font-bold text-indigo-800">
                {loading ? "Shuffling…" : "No card is ready."}
              </p>
            )}
          </section>

          <div className="space-y-2.5">
            {!revealed ? (
              <button
                type="button"
                onClick={revealCard}
                disabled={!currentCard}
                className="btn-toy flex w-full items-center justify-center gap-2 bg-amber-300 px-4 py-4 text-lg"
              >
                <Eye className="h-5 w-5" aria-hidden="true" />
                Tap to Flip / Reveal
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={hideCard}
                  className="btn-toy flex w-full items-center justify-center gap-2 bg-sky-200 px-4 py-3 text-sm"
                >
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  Hide Card
                </button>
                <button
                  type="button"
                  onClick={skipCard}
                  className="btn-toy flex w-full items-center justify-center gap-2 bg-white px-4 py-3 text-sm"
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                  Skip / Draw Again (no penalty)
                </button>
                <button
                  type="button"
                  onClick={completeTurn}
                  className="btn-toy flex w-full items-center justify-center gap-2 bg-emerald-300 px-4 py-4 text-base"
                >
                  <Check className="h-5 w-5" aria-hidden="true" />
                  Complete &amp; Next Turn
                </button>
              </>
            )}
          </div>
        </>
      )}

      {confirmExit && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-indigo-950/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-game-title"
            className="toy-card w-full max-w-sm bg-white p-5 text-center"
          >
            <p className="text-5xl" aria-hidden="true">👋</p>
            <h2 id="leave-game-title" className="mt-2 text-2xl font-black text-indigo-950">
              Leave this game?
            </h2>
            <p className="mt-2 text-sm font-bold text-indigo-700">
              Your current turn will end.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="btn-toy flex items-center justify-center gap-1 bg-emerald-300 px-2 py-3 text-sm"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Keep Playing
              </button>
              <button
                type="button"
                onClick={leaveGame}
                className="btn-toy flex items-center justify-center gap-1 bg-rose-200 px-2 py-3 text-sm"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Home
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
