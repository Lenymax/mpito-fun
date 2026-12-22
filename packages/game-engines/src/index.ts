import { familyDeck } from "./tod-decks/family";
import { friendsDeck } from "./tod-decks/friends";
import { spicy18Deck } from "./tod-decks/spicy18";
import { workDeck } from "./tod-decks/work";
import type { DeckId, TruthOrDareDeck } from "./tod-decks/types";

export { TOD_DECKS, loadDeck } from "./tod-decks";
export type {
  DeckId,
  DeckMetadata,
  PromptCard,
  TruthOrDareDeck,
} from "./tod-decks";
export { CHARADES_CARDS, matchesCharadesGuess } from "./charades-cards";
export type {
  CharadesCard,
  CharadesDifficulty,
  CharadesVisual,
} from "./charades-cards";

export const SERVER_TOD_DECKS: Record<DeckId, TruthOrDareDeck> = {
  family: familyDeck,
  friends: friendsDeck,
  work: workDeck,
  spicy18: spicy18Deck,
};

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

export function isValidMessageSize(message: string): boolean {
  return new TextEncoder().encode(message).length <= 4 * 1024;
}

export function isValidCustomCard(text: string): boolean {
  return typeof text === "string" && text.trim().length > 0 && text.trim().length <= 160;
}

export async function hashReconnectToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

export function resolvePublicPlayerId(
  players: readonly { id: string; userId: string | null }[],
  userId: string,
  proposedPublicId: string,
): string {
  return players.find((player) => player.userId === userId)?.id || proposedPublicId;
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const limit = Math.floor(256 / chars.length) * chars.length;
  let code = "";
  while (code.length < 6) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < limit) code += chars[byte % chars.length];
      if (code.length === 6) break;
    }
  }
  return code;
}
