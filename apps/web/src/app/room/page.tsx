"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Check, Crown, Play, Users } from "lucide-react";
import { CouplesSyncView } from "@/components/games/CouplesSyncView";
import { HintRushView } from "@/components/games/HintRushView";
import { TruthOrDareView } from "@/components/games/TruthOrDareView";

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
}

const GAMES = [
  { id: "truth-or-dare", label: "Truth or Dare" },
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
    // Automatically map Codespaces port 3000 -> 8787
    if (host.endsWith(".app.github.dev")) {
      const wsHost = host.replace("-3000.", "-8787.");
      return `wss://${wsHost}/room/${roomCode}?${params}`;
    }
  }

  return `ws://localhost:8787/room/${roomCode}?${params}`;
}

function RoomClient() {
  const searchParams = useSearchParams();
  const roomCode = (searchParams.get("code") || "MP42").toUpperCase();
  const playerName = searchParams.get("name") || "Guest";

  const playerId = useMemo(() => {
    if (typeof window === "undefined") return "temp";
    const key = "mpito_player_id";
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(key, id);
    }
    return id;
  }, []);

  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<"connecting" | "connected" | "closed">(
    "connecting"
  );
  const [copied, setCopied] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const wsUrl = buildWebSocketUrl(roomCode, playerName, playerId);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => setStatus("connected");
    ws.onclose = () => setStatus("closed");
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "STATE_SYNC") {
          setRoomState(data.state);
        }
      } catch {
        // Ignore malformed packets
      }
    };

    return () => ws.close();
  }, [roomCode, playerName, playerId]);

  const sendAction = (type: string, payload?: Record<string, unknown>) => {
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
            status === "connected" ? "text-emerald-400" : "text-amber-400"
          }
        >
          ● {status}
        </span>
      </div>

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

      {roomState?.gameType === "truth-or-dare" && (
        <div className="mb-5">
          <TruthOrDareView
            activePlayerId={activePlayerId}
            activePlayerName={activePlayerName}
            isMyTurn={activePlayerId === playerId}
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