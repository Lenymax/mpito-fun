"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Flame, Plus, SkipForward } from "lucide-react";
import { loadDeck, TOD_DECKS, type DeckId } from "@/lib/tod-decks";
import type { PromptCard, TruthOrDareDeck } from "@/lib/tod-decks";

interface Props {
  activePlayerName: string;
  isMyTurn: boolean;
  isHost: boolean;
  roundData: Record<string, unknown>;
  onAction: (type: string, payload?: Record<string, unknown>) => void;
  activePlayerId: string;
  isSpicy?: boolean;
}

const isDeckId = (value: unknown): value is DeckId =>
  TOD_DECKS.some((deck) => deck.id === value);

export function TruthOrDareView({
  activePlayerName,
  isMyTurn,
  isHost,
  roundData,
  onAction,
  activePlayerId,
  isSpicy = false,
}: Props) {
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [ageGateLoaded, setAgeGateLoaded] = useState(false);
  const [loadedDeck, setLoadedDeck] = useState<TruthOrDareDeck | null>(null);
  const [customText, setCustomText] = useState("");
  const [customType, setCustomType] = useState<"truth" | "dare">("truth");
  const [loadError, setLoadError] = useState<string | null>(null);

  const deckId: DeckId = isDeckId(roundData.deckId)
    ? roundData.deckId
    : isSpicy
      ? "spicy18"
      : "family";
  const selectedDeck = TOD_DECKS.find((deck) => deck.id === deckId)!;
  const mode = roundData.mode as "truth" | "dare" | undefined;
  const prompt = roundData.prompt as string | undefined;
  const usedPromptIds =
    (roundData.usedPromptIds as Record<string, string[]>) || {};
  const customCards =
    (roundData.customCards as PromptCard[]) || [];

  useEffect(() => {
    setAgeConfirmed(
      window.sessionStorage.getItem("mpito-tod-18-consent") === "confirmed",
    );
    setAgeGateLoaded(true);
  }, []);

  useEffect(() => {
    if (selectedDeck.isAdult && !ageConfirmed) {
      setLoadedDeck(null);
      return;
    }

    let active = true;
    setLoadError(null);
    loadDeck(deckId).then(
      (deck) => {
        if (active) setLoadedDeck(deck);
      },
      () => {
        if (active) setLoadError("This deck could not be loaded. Please try again.");
      },
    );
    return () => {
      active = false;
    };
  }, [deckId, selectedDeck.isAdult, ageConfirmed]);

  const choose = (type: "truth" | "dare") => {
    if (!loadedDeck) return;
    const key = `${deckId}:${type}`;
    const used = usedPromptIds[key] || [];
    let remaining = (type === "truth" ? loadedDeck.truths : loadedDeck.dares)
      .concat(customCards.filter((card) => card.id.startsWith(`${type}-custom-`)))
      .filter((card) => !used.includes(card.id));
    const nextUsed = remaining.length === 0 ? [] : [...used];
    if (remaining.length === 0) {
      remaining = (type === "truth" ? loadedDeck.truths : loadedDeck.dares)
        .concat(customCards.filter((card) => card.id.startsWith(`${type}-custom-`)));
    }
    const card = remaining[Math.floor(Math.random() * remaining.length)];
    if (!card) return;

    onAction("SET_ROUND_DATA", {
      roundData: {
        deckId,
        mode: type,
        prompt: card.text,
        promptId: card.id,
        usedPromptIds: { ...usedPromptIds, [key]: [...nextUsed, card.id] },
      },
    });
  };

  const completeTurn = (awardPoint: boolean) => {
    if (awardPoint) {
      onAction("ADD_SCORE", { playerId: activePlayerId, points: 10 });
    }
    onAction("NEXT_TURN", {
      roundData: {
        deckId,
        usedPromptIds,
        customCards,
      },
    });
  };

  const addCustomCard = (event: React.FormEvent) => {
    event.preventDefault();
    const text = customText.trim();
    if (!text) return;
    const newCard = {
      id: `${customType}-custom-${crypto.randomUUID()}`,
      text,
    };
    onAction("SET_ROUND_DATA", {
      roundData: { customCards: [...customCards, newCard] },
    });
    setCustomText("");
  };

  const confirmAge = () => {
    window.sessionStorage.setItem("mpito-tod-18-consent", "confirmed");
    setAgeConfirmed(true);
  };

  if (selectedDeck.isAdult && (!ageGateLoaded || !ageConfirmed)) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/70 px-5 py-8">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tod-age-gate-title"
          className="toy-card w-full max-w-md space-y-4 bg-rose-100 p-5 text-center"
        >
          <p className="text-4xl" aria-hidden="true">🔥🔞</p>
          <h2 id="tod-age-gate-title" className="text-xl font-black text-rose-900">
            18+ Age & Consent Gate
          </h2>
          <p className="text-sm font-bold text-indigo-900">
            Everyone playing must be 18 or older. Prompts are playful and
            consensual; anyone may pass at any time, without explanation.
          </p>
          <button
            type="button"
            onClick={confirmAge}
            className="btn-toy w-full bg-rose-300 py-3.5 text-sm"
          >
            I confirm everyone is 18+ and agrees to play
          </button>
          <button
            type="button"
            onClick={() =>
              onAction("SET_ROUND_DATA", {
                roundData: { deckId: "family", mode: "", prompt: "" },
              })
            }
            className="btn-toy w-full bg-white py-2.5 text-xs"
          >
            Not now — choose another deck
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="toy-card space-y-4 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-black uppercase tracking-wider text-indigo-900">
          🎲 Truth or Dare
        </span>
        <span className="text-xs font-bold text-indigo-700">
          Turn: <strong className="text-indigo-950">{activePlayerName}</strong>
        </span>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-indigo-600">
          Pick a deck
        </p>
        <div className="grid grid-cols-2 gap-2">
          {TOD_DECKS.map((deck) => (
            <button
              key={deck.id}
              type="button"
              onClick={() =>
                onAction("SET_ROUND_DATA", {
                  roundData: { deckId: deck.id, mode: "", prompt: "" },
                })
              }
              className={`btn-toy flex min-h-14 items-center justify-center gap-1.5 px-2 py-2 text-sm ${
                deck.id === deckId ? deck.color : "bg-white"
              }`}
              aria-pressed={deck.id === deckId}
            >
              <span className="text-xl" aria-hidden="true">{deck.emoji}</span>
              <span>{deck.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-1 text-center text-[10px] font-bold text-indigo-500">
          {selectedDeck.totalCount} cards · {selectedDeck.truthCount} truths · {selectedDeck.dareCount} dares
        </p>
      </div>

      {loadError && (
        <p className="rounded-xl bg-rose-100 p-3 text-xs font-bold text-rose-900">
          {loadError}
        </p>
      )}

      {!prompt ? (
        <div className="space-y-3 py-2 text-center">
          <p className="text-sm font-semibold text-indigo-800">
            {isMyTurn
              ? "Your turn! Pick your challenge:"
              : `Waiting for ${activePlayerName} to pick...`}
          </p>
          {(isMyTurn || isHost) && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!loadedDeck}
                onClick={() => choose("truth")}
                className="btn-toy bg-sky-300 py-3.5 text-sm"
              >
                TRUTH
              </button>
              <button
                type="button"
                disabled={!loadedDeck}
                onClick={() => choose("dare")}
                className="btn-toy bg-rose-300 py-3.5 text-sm"
              >
                DARE
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border-4 border-indigo-900 bg-amber-50 p-5 text-center shadow-[0_4px_0_#21164a]">
            <span className={`mb-2 inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase ${
              mode === "truth" ? "bg-sky-200 text-sky-900" : "bg-rose-200 text-rose-900"
            }`}>
              {mode}
            </span>
            <p className="text-base font-bold leading-snug text-indigo-950">{prompt}</p>
          </div>

          {(isHost || isMyTurn) && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => completeTurn(true)}
                className="btn-toy flex items-center justify-center gap-1.5 bg-emerald-300 py-3 text-xs"
              >
                <CheckCircle2 className="h-4 w-4" /> Completed (+10)
              </button>
              <button
                type="button"
                onClick={() => completeTurn(false)}
                className="btn-toy flex items-center justify-center gap-1.5 bg-slate-200 py-3 text-xs"
              >
                <SkipForward className="h-4 w-4" /> Pass (no penalty)
              </button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={addCustomCard} className="space-y-2 border-t-2 border-dashed border-indigo-200 pt-3">
        <label className="block text-xs font-black text-indigo-800" htmlFor="custom-tod-card">
          + Add Custom Card
        </label>
        <div className="flex gap-2">
          <select
            aria-label="Custom card type"
            value={customType}
            onChange={(event) => setCustomType(event.target.value as "truth" | "dare")}
            className="toy-input w-24 px-2 text-xs"
          >
            <option value="truth">Truth</option>
            <option value="dare">Dare</option>
          </select>
          <input
            id="custom-tod-card"
            value={customText}
            onChange={(event) => setCustomText(event.target.value)}
            maxLength={180}
            placeholder="Add an inside joke..."
            className="toy-input min-w-0 flex-1 px-3 py-2 text-xs"
          />
          <button type="submit" disabled={!customText.trim()} className="btn-toy bg-amber-300 px-3">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        {customCards.length > 0 && (
          <p className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-500">
            <Flame className="h-3 w-3" /> {customCards.length} group card{customCards.length === 1 ? "" : "s"} added
          </p>
        )}
      </form>
    </div>
  );
}
