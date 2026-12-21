"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Globe, Flag, MapPin, Trophy, Loader2, Play } from "lucide-react";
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
      <main className="mx-auto min-h-screen max-w-md px-5 pt-8 pb-28">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/home"
          className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="flex items-center gap-1.5 text-amber-600">
          <Trophy className="h-5 w-5" />
          <h1 className="text-lg font-black text-indigo-950">Leaderboards</h1>
        </div>
        <div className="w-16" />
      </div>

      {/* Scope Tabs */}
      <div className="toy-card mb-4 grid grid-cols-3 gap-1.5 bg-white p-1.5">
        {TABS.map((tab) => {
          const active = scope === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setScope(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                active
                  ? "btn-toy bg-violet-300 text-indigo-950"
                  : "rounded-xl text-indigo-600 hover:bg-indigo-100"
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
          <div className="w-28">
            <label htmlFor="country-filter" className="mb-1 block text-[10px] font-black tracking-wide text-indigo-950">
              COUNTRY
            </label>
            <input
              id="country-filter"
              type="text"
              maxLength={4}
              placeholder="KE"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              className="toy-input w-full px-3 py-2 text-xs uppercase tracking-wider"
            />
          </div>
          {scope === "regional" && (
            <div className="flex-1">
              <label htmlFor="region-filter" className="mb-1 block text-[10px] font-black tracking-wide text-indigo-950">
                CITY / REGION
              </label>
              <input
                id="region-filter"
                type="text"
                maxLength={24}
                placeholder="EMBU"
                value={regionCode}
                onChange={(e) => setRegionCode(e.target.value.toUpperCase())}
                className="toy-input w-full px-3 py-2 text-xs uppercase tracking-wider"
              />
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {!isSupabaseConfigured ? (
        <div className="toy-card bg-amber-200 p-5 text-center text-xs font-bold text-indigo-900">
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
          <code>apps/web/.env.local</code> to load live rankings.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm font-bold text-indigo-700">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading rankings...
        </div>
      ) : error ? (
        <div className="toy-card bg-rose-200 p-4 text-xs font-bold text-rose-900">
          Failed to load leaderboard: {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="toy-card space-y-4 bg-white p-8 text-center">
          <p className="text-sm font-bold text-indigo-900">
            No ranked players in this bracket yet. Play a match to claim #1!
          </p>
          <Link
            href="/play/setup"
            className="btn-toy inline-flex w-full items-center justify-center gap-2 bg-emerald-300 px-4 py-3 text-sm"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Start a Match
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((player) => (
            <div
              key={player.id}
              className="toy-card flex items-center justify-between bg-white px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black ${
                    player.rank === 1
                      ? "border-2 border-indigo-900 bg-amber-300 text-indigo-950"
                      : player.rank === 2
                        ? "border-2 border-indigo-900 bg-slate-200 text-indigo-950"
                        : player.rank === 3
                          ? "border-2 border-indigo-900 bg-orange-300 text-indigo-950"
                          : "border-2 border-indigo-900 bg-indigo-100 text-indigo-700"
                  }`}
                >
                  {player.rank}
                </span>
                <div>
                  <p className="text-sm font-black text-indigo-950">
                    {player.display_name}
                  </p>
                  <p className="text-[11px] font-semibold text-indigo-600">
                    {player.region_code}, {player.country_code} · {player.wins}W /{" "}
                    {player.games_played}P
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-black text-violet-700">
                  {player.total_points} pts
                </p>
                <p className="text-[10px] font-bold text-indigo-500">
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
        className="btn-toy mx-auto mt-4 mb-28 flex max-w-md items-center justify-center gap-2 bg-pink-200 py-3 text-xs"
      >
        <Trophy className="h-4 w-4 text-amber-600" />
        View Regional, National &amp; Global Leaderboards
      </Link>
    </>
  );
}