export const GUEST_COINS_KEY = "mpito_guest_coins";
export const GUEST_OWNED_ITEMS_KEY = "mpito_guest_owned_items";
export const GUEST_WALLET_EVENT = "mpito-guest-wallet-updated";

export function readGuestCoinBalance() {
  const balance = Number(localStorage.getItem(GUEST_COINS_KEY) || 0);
  return Number.isFinite(balance) ? Math.max(0, Math.floor(balance)) : 0;
}

export function writeGuestCoinBalance(balance: number) {
  const nextBalance = Math.max(0, Math.floor(balance));
  localStorage.setItem(GUEST_COINS_KEY, String(nextBalance));
  window.dispatchEvent(new Event(GUEST_WALLET_EVENT));
}

export function readGuestOwnedItems(): string[] {
  const stored = localStorage.getItem(GUEST_OWNED_ITEMS_KEY);
  if (!stored) return [];
  const parsed: unknown = JSON.parse(stored);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === "string")
    : [];
}

export function writeGuestOwnedItems(items: string[]) {
  localStorage.setItem(GUEST_OWNED_ITEMS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(GUEST_WALLET_EVENT));
}
