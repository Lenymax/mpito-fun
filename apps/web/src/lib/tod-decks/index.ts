import type { TruthOrDareDeck } from "./types";

export type { PromptCard, TruthOrDareDeck } from "./types";

export interface DeckMetadata {
  id: "family" | "friends" | "work" | "spicy18";
  label: string;
  emoji: string;
  color: string;
  isAdult: boolean;
  truthCount: number;
  dareCount: number;
  totalCount: number;
}

export const TOD_DECKS: DeckMetadata[] = [
  { id: "family", label: "Family", emoji: "🏠", color: "bg-sky-200", isAdult: false, truthCount: 125, dareCount: 125, totalCount: 250 },
  { id: "friends", label: "Friends", emoji: "🎉", color: "bg-amber-200", isAdult: false, truthCount: 130, dareCount: 130, totalCount: 260 },
  { id: "work", label: "Work", emoji: "💼", color: "bg-emerald-200", isAdult: false, truthCount: 125, dareCount: 125, totalCount: 250 },
  { id: "spicy18", label: "Spicy 18+", emoji: "🔥", color: "bg-rose-200", isAdult: true, truthCount: 130, dareCount: 130, totalCount: 260 },
];

export type DeckId = DeckMetadata["id"];

export async function loadDeck(id: DeckId): Promise<TruthOrDareDeck> {
  switch (id) {
    case "family":
      return (await import("./family")).familyDeck;
    case "friends":
      return (await import("./friends")).friendsDeck;
    case "work":
      return (await import("./work")).workDeck;
    case "spicy18":
      return (await import("./spicy18")).spicy18Deck;
  }
}
