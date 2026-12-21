"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Coins, Loader2, ShoppingBag } from "lucide-react";
import {
  GUEST_WALLET_EVENT,
  readGuestCoinBalance,
  readGuestOwnedItems,
  writeGuestCoinBalance,
  writeGuestOwnedItems,
} from "@/lib/guest-wallet";
import { getSupabase } from "@/lib/supabase";
import { useToast } from "@/components/ToastProvider";

const STORE_ITEMS = [
  {
    id: "couples-deep-dive",
    title: "Couples Deep Dive Pack",
    description: "Sweet questions for closer conversations.",
    emoji: "💞",
    price: 120,
    tag: "Deck pack",
  },
  {
    id: "spicy18-bonus",
    title: "Spicy 18+ Bonus Pack",
    description: "Extra playful prompts for consenting adults.",
    emoji: "🔥",
    price: 150,
    tag: "18+ deck",
  },
  {
    id: "neon-dice",
    title: "Neon Dice Skin",
    description: "A bright new look for your dice.",
    emoji: "🎲",
    price: 80,
    tag: "Cosmetic",
  },
  {
    id: "golden-card-back",
    title: "Golden Card Back",
    description: "Give your cards a little sparkle.",
    emoji: "🃏",
    price: 100,
    tag: "Cosmetic",
  },
] as const;

interface StoreAccount {
  coin_balance: number;
  owned_item_ids: string[];
  was_purchased?: boolean;
}

function getStoreAccountRow(data: unknown): StoreAccount {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new Error("Your store account could not be loaded.");
  }
  const record = row as Record<string, unknown>;
  const balance = Number(record.coin_balance);
  if (!Number.isFinite(balance) || balance < 0) {
    throw new Error("Your coin balance could not be read.");
  }
  return {
    coin_balance: Math.floor(balance),
    owned_item_ids: Array.isArray(record.owned_item_ids)
      ? record.owned_item_ids.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
    was_purchased:
      typeof record.was_purchased === "boolean"
        ? record.was_purchased
        : undefined,
  };
}

export default function StorePage() {
  const { showToast } = useToast();
  const [coinBalance, setCoinBalance] = useState(0);
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [buyingItem, setBuyingItem] = useState<string | null>(null);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setAccountError(null);
    try {
      const supabase = getSupabase();
      if (!supabase) {
        setSignedIn(false);
        setCoinBalance(readGuestCoinBalance());
        setOwnedItems(readGuestOwnedItems());
        return;
      }

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) {
        setSignedIn(false);
        setCoinBalance(readGuestCoinBalance());
        setOwnedItems(readGuestOwnedItems());
        return;
      }

      setSignedIn(true);
      const { data, error } = await supabase.rpc("get_mpito_store_account");
      if (error) throw error;
      const account = getStoreAccountRow(data);
      setCoinBalance(account.coin_balance);
      setOwnedItems(account.owned_item_ids);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Your store account could not be loaded.";
      setAccountError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    const refreshGuestWallet = () => {
      if (!signedIn) {
        setCoinBalance(readGuestCoinBalance());
        setOwnedItems(readGuestOwnedItems());
      }
    };
    window.addEventListener(GUEST_WALLET_EVENT, refreshGuestWallet);
    window.addEventListener("storage", refreshGuestWallet);
    return () => {
      window.removeEventListener(GUEST_WALLET_EVENT, refreshGuestWallet);
      window.removeEventListener("storage", refreshGuestWallet);
    };
  }, [signedIn]);

  const purchase = async (itemId: string, price: number) => {
    if (loading || accountError || buyingItem || ownedItems.includes(itemId)) {
      return;
    }
    const shortfall = price - coinBalance;
    if (shortfall > 0) {
      showToast(`Need ${shortfall} more coins.`, "info");
      return;
    }

    setBuyingItem(itemId);
    try {
      if (signedIn) {
        const supabase = getSupabase();
        if (!supabase) throw new Error("Store account is not configured.");
        const { data, error } = await supabase.rpc(
          "purchase_mpito_store_item",
          { p_item_id: itemId },
        );
        if (error) {
          if (error.message.includes("INSUFFICIENT_COINS")) {
            await loadAccount();
            showToast("Your balance changed. Please try again.", "info");
            return;
          }
          throw error;
        }
        const account = getStoreAccountRow(data);
        setCoinBalance(account.coin_balance);
        setOwnedItems(account.owned_item_ids);
      } else {
        const currentBalance = readGuestCoinBalance();
        if (currentBalance < price) {
          setCoinBalance(currentBalance);
          showToast(`Need ${price - currentBalance} more coins.`, "info");
          return;
        }
        const nextOwnedItems = [...readGuestOwnedItems(), itemId];
        writeGuestCoinBalance(currentBalance - price);
        writeGuestOwnedItems(nextOwnedItems);
        setCoinBalance(currentBalance - price);
        setOwnedItems(nextOwnedItems);
      }
      showToast("Added to your toy box!");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "The purchase could not be completed.";
      showToast(message, "error");
    } finally {
      setBuyingItem(null);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pt-8 pb-28">
      <header className="mb-5 flex items-center justify-between">
        <Link href="/home" className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
        </Link>
        <h1 className="flex items-center gap-2 text-xl font-black text-indigo-950">
          <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          Toy Shop
        </h1>
      </header>

      <section className="toy-card mb-5 flex items-center justify-between bg-amber-200 p-5">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-indigo-800">
            Your coin balance
          </p>
          <p className="mt-1 text-3xl font-black text-indigo-950">
            🪙 {loading ? "…" : accountError ? "Unavailable" : coinBalance}
          </p>
          <p className="mt-1 text-xs font-bold text-indigo-800">
            {signedIn ? "Synced to your account" : "Guest wallet on this device"}
          </p>
        </div>
        <Coins className="h-10 w-10 text-amber-700" aria-hidden="true" />
      </section>

      <p className="toy-card mb-4 bg-sky-100 p-3 text-center text-sm font-bold text-indigo-950">
        Play games or spin daily to earn coins!{" "}
        <Link href="/home" className="font-black underline underline-offset-2">
          Play now
        </Link>
      </p>

      {accountError && (
        <div role="alert" className="toy-card mb-4 bg-rose-100 p-4 text-sm font-bold text-rose-950">
          Could not load the store. {accountError}
          {signedIn && (
            <p className="mt-2 text-xs">
              Check your connection and account settings. If the store database
              migration has not been applied, run it and reload this page.
            </p>
          )}
          <button
            type="button"
            onClick={() => void loadAccount()}
            className="btn-toy mt-3 bg-white px-4 py-2 text-xs"
          >
            Reload store
          </button>
        </div>
      )}

      <div className="mb-3">
        <h2 className="text-lg font-black text-indigo-950">Little upgrades</h2>
        <p className="text-sm font-bold text-indigo-700">
          Pick a pack or give your games a fresh look.
        </p>
      </div>

      <div className="space-y-3">
        {STORE_ITEMS.map((item) => {
          const owned = ownedItems.includes(item.id);
          const shortfall = Math.max(0, item.price - coinBalance);
          const busy = buyingItem === item.id;
          return (
            <article key={item.id} className="toy-card bg-white p-4">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-indigo-900 bg-violet-100 text-3xl"
                  aria-hidden="true"
                >
                  {item.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-black text-indigo-950">{item.title}</h3>
                    <span className="rounded-full border-2 border-indigo-900 bg-sky-100 px-2 py-0.5 text-[10px] font-black text-indigo-950">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-indigo-700">
                    {item.description}
                  </p>
                  <p className="mt-2 text-sm font-black text-amber-800">
                    🪙 {item.price} coins
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void purchase(item.id, item.price)}
                disabled={loading || Boolean(accountError) || owned || Boolean(buyingItem) || shortfall > 0}
                className={`btn-toy mt-4 flex w-full items-center justify-center gap-2 px-4 py-3 text-sm ${
                  owned
                    ? "bg-emerald-200"
                    : shortfall > 0
                      ? "bg-slate-200 text-indigo-950 disabled:opacity-100"
                      : "bg-amber-300"
                }`}
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Buying…
                  </>
                ) : loading ? (
                  "Loading store…"
                ) : accountError ? (
                  "Store unavailable"
                ) : owned ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Owned
                  </>
                ) : shortfall > 0 ? (
                  `Need ${shortfall} more`
                ) : (
                  `Buy for ${item.price} coins`
                )}
              </button>
            </article>
          );
        })}
      </div>

      {loading && (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm font-bold text-indigo-700">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading your toy box…
        </p>
      )}
    </main>
  );
}
