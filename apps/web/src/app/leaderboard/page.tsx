"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Globe, Flag, MapPin, Trophy, Loader2 } from "lucide-react";
import {
  getSupabase,
  isSupabaseConfigured,
  type LeaderboardEntry,
} from "@/lib/supabase";

type Scope = "regional" | "national" | "global";

const TABS: { id: Scope; label: string; icon: React.ReactNode }[] = [
  { id: "regional", label: "Regional", icon: <MapPin className="h-3.5 w-3.5" /> },
  { id: "national", label: "National", icon: <Flag className="h-3.5 w-3.5" /> },
  { id: "global", label: "Global", icon: <Globe className="h-3.5 w-3.5" /> },
];

export default function LeaderboardPage() {
  const [scope, setScope] = useState<Scope>("regional");
  const [countryCode, setCountryCode] = useState("KE");
  const [regionCode, setRegionCode] = useState("EMBU");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const client = supabase;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const viewName =
        scope === "global"
          ? "leaderboard_global"
          : scope === "national"
            ? "leaderboard_national"
            : "leaderboard_regional";

      const rankCol =
        scope === "global"
          ? "global_rank"
          : scope === "national"
            ? "national_rank"
            : "regional_rank";

      let query = client
        .from(viewName)
        .select(
          `id, display_name, avatar_url, country_code, region_code, total_points, elo_rating, wins, games_played, ${rankCol}`
        )
        .order(rankCol, { ascending: true })
        .limit(50);

      if (scope === "national") {
        query = query.eq("country_code", countryCode.trim().toUpperCase());
      } else if (scope === "regional") {
        query = query
          .eq("country_code", countryCode.trim().toUpperCase())
          .eq("region_code", regionCode.trim().toUpperCase());
      }

      try {
        const { data, error: queryError } = await query;

        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
          setEntries([]);
          return;
        }

        const mapped = (data || []).map((row) => {
          const r = row as Record<string, unknown>;
          return {
            id: String(r.id),
            display_name: String(r.display_name || "Player"),
            avatar_url: (r.avatar_url as string) || null,
            country_code: String(r.country_code || ""),
            region_code: String(r.region_code || ""),
            total_points: Number(r.total_points || 0),
            elo_rating: Number(r.elo_rating || 1000),
            wins: Number(r.wins || 0),
            games_played: Number(r.games_played || 0),
            rank: Number(r[rankCol] || 0),
          };
        });
        setEntries(mapped);
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "An unexpected error occurred."
        );
        setEntries([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [scope, countryCode, regionCode]);

  return (
    <>
      <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="flex items-center gap-1.5 text-amber-400">
          <Trophy className="h-5 w-5" />
          <h1 className="text-lg font-extrabold text-white">Leaderboards</h1>
        </div>
        <div className="w-16" />
      </div>

      {/* Scope Tabs */}
      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-1.5">
        {TABS.map((tab) => {
          const active = scope === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setScope(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                active
                  ? "bg-violet-600 text-white shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Region / Country Filters */}
      {scope !== "global" && (
        <div className="mb-4 flex gap-2">
          <input
            type="text"
            maxLength={4}
            placeholder="Country (KE)"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
            className="w-28 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-semibold uppercase tracking-wider outline-none focus:border-violet-500"
          />
          {scope === "regional" && (
            <input
              type="text"
              maxLength={24}
              placeholder="Region (EMBU)"
              value={regionCode}
              onChange={(e) => setRegionCode(e.target.value.toUpperCase())}
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-semibold uppercase tracking-wider outline-none focus:border-violet-500"
            />
          )}
        </div>
      )}

      {/* Results */}
      {!isSupabaseConfigured ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center text-xs text-amber-200">
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
          <code>apps/web/.env.local</code> to load live rankings.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading rankings...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          Failed to load leaderboard: {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
          No ranked players in this bracket yet. Play a match to claim #1!
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((player) => (
            <div
              key={player.id}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black ${
                    player.rank === 1
                      ? "bg-amber-400 text-zinc-950"
                      : player.rank === 2
                        ? "bg-zinc-300 text-zinc-950"
                        : player.rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-zinc-800 text-zinc-300"
                  }`}
                >
                  {player.rank}
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {player.display_name}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {player.region_code}, {player.country_code} · {player.wins}W /{" "}
                    {player.games_played}P
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-violet-300">
                  {player.total_points} pts
                </p>
                <p className="text-[10px] text-zinc-500">
                  ELO {player.elo_rating}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
      </main>
      <Link
        href="/leaderboard"
        className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 py-3 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
      >
        <Trophy className="h-4 w-4 text-amber-400" />
        View Regional, National &amp; Global Leaderboards
      </Link>
    </>
  );
}