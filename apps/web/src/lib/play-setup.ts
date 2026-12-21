export const PLAY_SETUP_KEY = "mpito-play-setup";

export const PLAY_CATEGORIES = [
  { id: "family", label: "Family", emoji: "🏠", color: "bg-sky-200" },
  { id: "friends", label: "Friends", emoji: "🎉", color: "bg-amber-200" },
  { id: "work", label: "Work", emoji: "💼", color: "bg-emerald-200" },
  { id: "couples", label: "Couples", emoji: "💞", color: "bg-pink-200" },
  { id: "spicy18", label: "Spicy 18+", emoji: "🔥", color: "bg-rose-200" },
] as const;

export type PlayCategory = (typeof PLAY_CATEGORIES)[number]["id"];

export interface PlayPlayer {
  id: string;
  name: string;
  avatar: string;
}

export interface PlaySetup {
  mode: "pass-play";
  category: PlayCategory;
  players: PlayPlayer[];
  spicyConsent: boolean;
}

export function isPlaySetup(value: unknown): value is PlaySetup {
  if (!value || typeof value !== "object") return false;
  const setup = value as Partial<PlaySetup>;
  return (
    setup.mode === "pass-play" &&
    PLAY_CATEGORIES.some((category) => category.id === setup.category) &&
    Array.isArray(setup.players) &&
    setup.players.length >= 2 &&
    setup.players.length <= 8 &&
    setup.players.every(
      (player) =>
        player &&
        typeof player.id === "string" &&
        typeof player.name === "string" &&
        player.name.trim().length > 0 &&
        typeof player.avatar === "string",
    ) &&
    typeof setup.spicyConsent === "boolean" &&
    (setup.category !== "spicy18" || setup.spicyConsent)
  );
}
