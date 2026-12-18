"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Check, Crown, Play, Users } from "lucide-react";
import { CouplesSyncView } from "@/components/games/CouplesSyncView";
import { HintRushView } from "@/components/games/HintRushView";
import { LunaBasicView } from "@/components/games/LunaBasicView";
import { TruthOrDareView } from "@/components/games/TruthOrDareView";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
}

interface RoomState {
  roomCode: string;
  gameType: string;
  players: Record<string, Player>;
  turnOrder: string[];
  currentTurnIndex: number;
  roundData: Record<string, unknown>;
  matchRecorded?: boolean;
}

const GAMES = [
  { id: "truth-or-dare", label: "Truth or Dare" },
  { id: "spicy-truth-or-dare", label: "Spicy Truth or Dare · 18+" },
  { id: "luna-basic", label: "Luna Basic" },
  { id: "hint-rush", label: "Hint Rush" },
  { id: "couples-sync", label: "Couples Sync" },
  { id: "color-clash", label: "Color Clash (Cards)" },
  { id: "ludo", label: "Ludo" },
  { id: "dice", label: "Dice" },
];

function buildWebSocketUrl(roomCode: string, name: string, playerId: string) {
  const params = new URLSearchParams({ name, playerId });
  const envUrl = process.env.NEXT_PUBLIC_REALTIME_URL;
  if (envUrl) {
    const url = new URL(envUrl);
    if (url.protocol === "https:") url.protocol = "wss:";
    if (url.protocol === "http:") url.protocol = "ws:";
    url.pathname = `${url.pathname.replace(/\/$/, "")}/room/${roomCode}`;
    url.search = params.toString();
    return url.toString();
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host.endsWith(".app.github.dev")) {
      const wsHost = host.replace("-3000.", "-8787.");
      return `wss://${wsHost}/room/${roomCode}?${params}`;
    }
  }

  return `ws://localhost:8787/room/${roomCode}?${params}`;
}

function getGuestPlayerId() {
  const key = "mpito_player_id";
  const storedId = sessionStorage.getItem(key);
  if (storedId) return storedId;

  const id = crypto.randomUUID();
  sessionStorage.setItem(key, id);
  return id;
}

function RoomClient() {
  const searchParams = useSearchParams();
  const roomCode = (searchParams.get("code") || "MP42").toUpperCase();
  const playerName = searchParams.get("name") || "Guest";

  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [status, setStatus] = useState<
    "connecting" | "connected" | "closed" | "error"
  >("connecting");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [matchMessage, setMatchMessage] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let cancelled = false;
    let ws: WebSocket | null = null;

    async function connect() {
      setStatus("connecting");
      setConnectionError(null);
      setMatchMessage(null);
      setMatchError(null);

      let accessToken: string | undefined;
      let id: string;

      if (isSupabaseConfigured) {
        const supabase = getSupabase();
        if (!supabase) {
          throw new Error("Supabase browser configuration is incomplete.");
        }

        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();
        if (sessionError) throw sessionError;

        const session = sessionData.session;
        if (session) {
          id = session.user.id;
          accessToken = session.access_token;
        } else {
          const { data, error } = await supabase.auth.signInAnonymously({
            options: { data: { display_name: playerName } },
          });
          if (error) {
            const message = error.message.toLowerCase();
            if (
              message.includes("anonymous") &&
              message.includes("disabled")
            ) {
              id = getGuestPlayerId();
            } else {
              throw error;
            }
          } else if (data.session) {
            id = data.session.user.id;
            accessToken = data.session.access_token;
          } else {
            throw new Error("Supabase did not return an authenticated session.");
          }
        }
      } else {
        id = getGuestPlayerId();
      }

      if (cancelled) return;
      setPlayerId(id);
      ws = new WebSocket(buildWebSocketUrl(roomCode, playerName, id));
      wsRef.current = ws;

      ws.onopen = () => {
        ws?.send(
          JSON.stringify({ type: "AUTH", payload: { accessToken } })
        );
      };
      ws.onclose = () => {
        if (!cancelled) {
          setStatus((current) => (current === "error" ? "error" : "closed"));
        }
      };
      ws.onerror = () => {
        if (!cancelled) {
          setStatus("error");
          setConnectionError("Could not connect to the realtime room.");
        }
      };
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "AUTH_OK") {
            setPlayerId(data.playerId);
            setStatus("connected");
          } else if (data.type === "AUTH_ERROR") {
            setStatus("error");
            setConnectionError(data.message || "Supabase authentication failed.");
          } else if (data.type === "ACTION_ERROR") {
            setMatchError(data.message || "The action could not be completed.");
          } else if (data.type === "MATCH_SAVED") {
            setMatchError(null);
            setMatchMessage("Match saved to your leaderboard profile.");
          } else if (data.type === "STATE_SYNC") {
            setRoomState(data.state);
          }
        } catch {
          // Ignore malformed packets.
        }
      };
    }

    connect().catch((error: unknown) => {
      if (cancelled) return;
      setStatus("error");
      setConnectionError(
        error instanceof Error ? error.message : "Could not start the room."
      );
    });

    return () => {
      cancelled = true;
      ws?.close();
    };
  }, [roomCode, playerName]);

  const sendAction = (type: string, payload?: Record<string, unknown>) => {
    if (type === "END_MATCH") {
      setMatchError(null);
      setMatchMessage(null);
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/room?code=${roomCode}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const me = roomState?.players[playerId];
  const playerList = Object.values(roomState?.players || {});
  const activePlayerId =
    roomState?.turnOrder[roomState.currentTurnIndex] || playerList[0]?.id || "";
  const activePlayerName =
    roomState?.players[activePlayerId]?.name || "Player";
  const roundData = roomState?.roundData || {};

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div>
          <span className="text-xs font-medium text-zinc-400">ROOM CODE</span>
          <h1 className="text-2xl font-black tracking-widest text-violet-400">
            {roomCode}
          </h1>
        </div>
        <button
          onClick={copyInviteLink}
          className="flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold hover:bg-zinc-700"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied!" : "Invite"}
        </button>
      </div>

      <div className="mb-4 flex items-center justify-between text-xs text-zinc-400">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {playerList.length} Player{playerList.length === 1 ? "" : "s"}
        </span>
        <span
          className={
            status === "connected"
              ? "text-emerald-400"
              : status === "error"
                ? "text-rose-400"
                : "text-amber-400"
          }
        >
          ● {status}
        </span>
      </div>

      {connectionError && (
        <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          {connectionError}
        </p>
      )}
      {matchMessage && (
        <p className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {matchMessage}
        </p>
      )}
      {matchError && (
        <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          {matchError}
        </p>
      )}

      <div className="mb-6 space-y-2">
        {playerList.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3"
          >
            <div className="flex items-center gap-2 font-medium">
              {p.isHost && <Crown className="h-4 w-4 text-amber-400" />}
              <span>
                {p.name} {p.id === playerId && "(You)"}
              </span>
            </div>
            <span className="text-sm font-bold text-violet-300">
              {p.score} pts
            </span>
          </div>
        ))}
      </div>

      {(roomState?.gameType === "truth-or-dare" ||
        roomState?.gameType === "spicy-truth-or-dare") && (
        <div className="mb-5">
          <TruthOrDareView
            activePlayerId={activePlayerId}
            activePlayerName={activePlayerName}
            isMyTurn={activePlayerId === playerId}
            isHost={Boolean(me?.isHost)}
            roundData={roundData}
            onAction={sendAction}
            isSpicy={roomState.gameType === "spicy-truth-or-dare"}
          />
        </div>
      )}

      {roomState?.gameType === "luna-basic" && (
        <div className="mb-5">
          <LunaBasicView
            activePlayerName={activePlayerName}
            isHost={Boolean(me?.isHost)}
            roundData={roundData}
            onAction={sendAction}
          />
        </div>
      )}

      {roomState?.gameType === "couples-sync" && (
        <div className="mb-5">
          <CouplesSyncView
            players={playerList}
            myId={playerId}
            isHost={Boolean(me?.isHost)}
            roundData={roundData}
            onAction={sendAction}
          />
        </div>
      )}

      {roomState?.gameType === "hint-rush" && (
        <div className="mb-5">
          <HintRushView
            activePlayerName={activePlayerName}
            isClueGiver={activePlayerId === playerId}
            isHost={Boolean(me?.isHost)}
            myId={playerId}
            roundData={roundData}
            onAction={sendAction}
          />
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          {me?.isHost ? "Pick a Game to Start" : `Current Mode: ${roomState?.gameType || "lobby"}`}
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {GAMES.map((game) => {
            const active = roomState?.gameType === game.id;
            return (
              <button
                key={game.id}
                disabled={!me?.isHost}
                onClick={() => sendAction("SELECT_GAME", { gameType: game.id })}
                className={`flex items-center justify-between rounded-xl border px-3 py-3 text-left text-xs font-semibold transition ${
                  active
                    ? "border-violet-500 bg-violet-600/20 text-white"
                    : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 disabled:opacity-50"
                }`}
              >
                <span>{game.label}</span>
                {me?.isHost && <Play className="h-3.5 w-3.5 text-violet-400" />}
              </button>
            );
          })}
        </div>
        {me?.isHost && roomState && roomState.gameType !== "lobby" && (
          <button
            disabled={roomState.matchRecorded}
            onClick={() => sendAction("END_MATCH")}
            className="mt-4 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {roomState.matchRecorded ? "MATCH SAVED" : "FINISH & SAVE MATCH"}
          </button>
        )}
      </div>
    </main>
  );
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
          Loading Mpito Fun room...
        </div>
      }
    >
      <RoomClient />
    </Suspense>
  );
}
