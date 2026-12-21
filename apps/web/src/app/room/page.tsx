"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Check, Crown, Play, Users } from "lucide-react";
import { CouplesSyncView } from "@/components/games/CouplesSyncView";
import { HintRushView } from "@/components/games/HintRushView";
import { ImageCharadesView } from "@/components/games/ImageCharadesView";
import { LunaBasicView } from "@/components/games/LunaBasicView";
import { TruthOrDareView } from "@/components/games/TruthOrDareView";
import { ReactionBar, type ReactionEvent } from "@/components/ReactionBar";
import { TurnTimerBar } from "@/components/TurnTimerBar";
import { getSavedAvatar } from "@/components/AvatarPicker";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  streak: number;
  isHost: boolean;
}

interface RoomState {
  roomCode: string;
  gameType: string;
  players: Record<string, Player>;
  turnOrder: string[];
  currentTurnIndex: number;
  turnEndsAt?: number;
  roundData: Record<string, unknown>;
  matchRecorded?: boolean;
}

const GAMES = [
  { id: "truth-or-dare", label: "Truth or Dare", emoji: "🎲" },
  { id: "spicy-truth-or-dare", label: "Truth or Dare · 18+", emoji: "🔥" },
  { id: "luna-basic", label: "Luna Basic", emoji: "🌙" },
  { id: "hint-rush", label: "Hint Rush", emoji: "💡" },
  { id: "couples-sync", label: "Couples Sync", emoji: "💞" },
  { id: "charades", label: "Image Charades", emoji: "🎭" },
  { id: "color-clash", label: "Color Clash (Cards)", emoji: "🃏" },
  { id: "ludo", label: "Ludo", emoji: "🎲" },
  { id: "dice", label: "Dice", emoji: "🎲" },
];

function buildWebSocketUrl(
  roomCode: string,
  name: string,
  playerId: string,
  avatar: string
) {
  const params = new URLSearchParams({ name, playerId, avatar });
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
  const avatarParam = searchParams.get("avatar");

  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [status, setStatus] = useState<
    "connecting" | "connected" | "closed" | "error"
  >("connecting");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [matchMessage, setMatchMessage] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [reactionEvents, setReactionEvents] = useState<ReactionEvent[]>([]);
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
      const selectedAvatar =
        avatarParam || (typeof window !== "undefined" ? getSavedAvatar() : "🦁");
      ws = new WebSocket(
        buildWebSocketUrl(roomCode, playerName, id, selectedAvatar)
      );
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
          } else if (data.type === "REACTION_EVENT") {
            setReactionEvents((events) =>
              events.some((reaction) => reaction.id === data.id)
                ? events
                : [...events, data as ReactionEvent].slice(-24)
            );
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
  }, [roomCode, playerName, avatarParam]);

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

  const sendReaction = (emoji: string, id: string) => {
    const reaction: ReactionEvent = {
      id,
      playerId,
      playerName: me?.name || playerName,
      emoji,
    };
    setReactionEvents((events) => [...events, reaction].slice(-24));
    sendAction("REACTION", { emoji, id });
  };

  return (
    <main className="mx-auto max-w-md px-5 pb-28 pt-8">
      <div className="toy-card mb-6 flex items-center justify-between bg-violet-200 p-4">
        <div>
          <span className="text-xs font-black text-indigo-700">ROOM CODE</span>
          <h1 className="text-2xl font-black tracking-widest text-indigo-950">
            {roomCode}
          </h1>
        </div>
        <button
          onClick={copyInviteLink}
          className="btn-toy flex items-center gap-1.5 bg-white px-3.5 py-2 text-xs"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied!" : "Invite"}
        </button>
      </div>

      <div className="mb-4 flex items-center justify-between text-xs font-bold text-indigo-700">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {playerList.length} Player{playerList.length === 1 ? "" : "s"}
        </span>
        <span
          className={
            status === "connected"
              ? "text-emerald-700"
              : status === "error"
                ? "text-rose-700"
                : "text-amber-700"
          }
        >
          ● {status}
        </span>
      </div>

      {connectionError && (
        <p className="toy-card mb-4 bg-rose-200 p-3 text-xs font-bold text-rose-900">
          {connectionError}
        </p>
      )}
      {matchMessage && (
        <p className="toy-card mb-4 bg-emerald-200 p-3 text-xs font-bold text-emerald-900">
          {matchMessage}
        </p>
      )}
      {matchError && (
        <p className="toy-card mb-4 bg-rose-200 p-3 text-xs font-bold text-rose-900">
          {matchError}
        </p>
      )}

      <div className="mb-6 space-y-2">
        {playerList.map((p) => (
          <div
            key={p.id}
            className="toy-card flex items-center justify-between bg-white px-4 py-3"
          >
            <div className="flex items-center gap-2 font-bold">
              <span className="text-2xl" aria-hidden="true">{p.avatar || "🦁"}</span>
              {p.isHost && <Crown className="h-4 w-4 text-amber-500" />}
              <span className="text-indigo-950">
                {p.name} {p.id === playerId && "(You)"}
              </span>
              {p.streak >= 2 && (
                <span className="rounded-full border-2 border-indigo-900 bg-amber-200 px-2 py-0.5 text-xs font-black">
                  🔥 x{p.streak}
                </span>
              )}
            </div>
            <span className="text-sm font-black text-violet-700">
              {p.score} pts
            </span>
          </div>
        ))}
      </div>

      {roomState?.gameType !== "charades" && (
        <TurnTimerBar turnEndsAt={roomState?.turnEndsAt} />
      )}

      {roundData.finished === true && (
        <section className="toy-card mb-5 bg-amber-200 p-5 text-center">
          <p className="mb-3 text-2xl font-black">🏁 ROUND COMPLETE!</p>
          <button
            type="button"
            disabled={!me?.isHost}
            onClick={() => sendAction("REMATCH")}
            className="btn-toy w-full bg-emerald-300 px-4 py-4 text-xl"
          >
            {me?.isHost ? "PLAY AGAIN" : "WAITING FOR HOST"}
          </button>
        </section>
      )}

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

      {roomState?.gameType === "charades" && (
        <div className="mb-5">
          <ImageCharadesView
            activePlayerId={activePlayerId}
            activePlayerName={activePlayerName}
            myId={playerId}
            isHost={Boolean(me?.isHost)}
            turnEndsAt={roomState.turnEndsAt}
            roundData={roundData}
            onAction={sendAction}
          />
        </div>
      )}

      <div className="toy-card bg-white p-4">
        <p className="mb-3 text-xs font-black uppercase tracking-wider text-indigo-700">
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
                className={`btn-toy flex items-center justify-between px-3 py-3 text-left text-xs ${
                  active
                    ? "bg-violet-300"
                    : "bg-amber-100 hover:bg-amber-200"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true">{game.emoji}</span>
                  {game.label}
                </span>
                {me?.isHost && <Play className="h-3.5 w-3.5 text-indigo-700" />}
              </button>
            );
          })}
        </div>
        {me?.isHost && roomState && roomState.gameType !== "lobby" && (
          <>
            {roundData.finished !== true && (
              <button
                type="button"
                onClick={() => sendAction("FINISH_ROUND")}
                className="btn-toy mt-4 w-full bg-amber-300 px-4 py-3 text-sm"
              >
                FINISH ROUND
              </button>
            )}
            <button
              disabled={roomState.matchRecorded}
              onClick={() => sendAction("END_MATCH")}
              className="btn-toy mt-3 w-full bg-emerald-300 px-4 py-3 text-sm"
            >
              {roomState.matchRecorded ? "MATCH SAVED" : "FINISH & SAVE MATCH"}
            </button>
          </>
        )}
      </div>
      <ReactionBar
        events={reactionEvents}
        onReact={sendReaction}
        onEventComplete={(id) =>
          setReactionEvents((events) =>
            events.filter((reaction) => reaction.id !== id)
          )
        }
      />
    </main>
  );
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm font-bold text-indigo-700">
          Loading Mpito Fun room...
        </div>
      }
    >
      <RoomClient />
    </Suspense>
  );
}
