import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

let client: SupabaseClient | null = null;

/**
 * Lazily returns a shared Supabase browser client.
 * Returns null when env vars aren't configured yet so static builds never crash.
 */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseUrl || !supabasePublishableKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabasePublishableKey);
  }
  return client;
}

export interface LeaderboardEntry {
  id: string;
  display_name: string;
  avatar_url: string | null;
  country_code: string;
  region_code: string;
  total_points: number;
  elo_rating: number;
  wins: number;
  games_played: number;
  rank: number;
}