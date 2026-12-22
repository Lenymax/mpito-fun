"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Share2, Check, Crown, Play, Users, X } from "lucide-react";
import Link from "next/link";
import { CouplesSyncView } from "@/components/games/CouplesSyncView";
import { HintRushView } from "@/components/games/HintRushView";
import { ImageCharadesView } from "@/components/games/ImageCharadesView";
import { LunaBasicView } from "@/components/games/LunaBasicView";
import { TruthOrDareView } from "@/components/games/TruthOrDareView";
import { ReactionBar, type ReactionEvent } from "@/components/ReactionBar";
import { TurnTimerBar } from "@/components/TurnTimerBar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SoundEffectsToggle, useSoundEffects } from "@/components/SoundEffects";
import { getSavedAvatar } from "@/components/AvatarPicker";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { TOD_DECKS, type DeckId } from "@/lib/tod-decks";
import { useToast } from "@/components/ToastProvider";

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
  avatar: string
) {
  const params = new URLSearchParams({ name, avatar });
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
    if (
      (host === "localhost" || host === "127.0.0.1") &&
      window.location.protocol === "http:"
    ) {
      return `ws://localhost:8787/room/${roomCode}?${params}`;
    }
  }

  throw new Error(
    "Online rooms are not configured for this site. Please contact the app operator."
  );
}


const isGameId = (value: string | null): value is (typeof GAMES)[number]["id"] =>
  GAMES.some((game) => game.id === value);
const isDeckId = (value: string | null): value is DeckId =>
  TOD_DECKS.some((deck) => deck.id === value);

function RoomClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRoomCode = (searchParams.get("code") || "").trim().toUpperCase();
  const roomCode = /^[A-Z0-9]{6}$/.test(rawRoomCode) ? rawRoomCode : "";
  const playerName = searchParams.get("name") || "Guest";
  const avatarParam = searchParams.get("avatar");
  const requestedGame = searchParams.get("game");
  const requestedDeck = searchParams.get("deck");
  const { play } = useSoundEffects();
  const { showToast } = useToast();

  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [status, setStatus] = useState<
    "connecting" | "reconnecting" | "connected" | "error"
  >("connecting");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [matchMessage, setMatchMessage] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [reactionEvents, setReactionEvents] = useState<ReactionEvent[]>([]);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const leavingRef = useRef(false);
  const lastWinnerRef = useRef<string | null>(null);
  const lastTurnRef = useRef<{ gameType: string; playerId: string } | null>(null);

  useEffect(() => {
    leavingRef.current = false;
    if (!roomCode) {
      router.replace("/home");
      return;
    }
    let cancelled = false;
    let activeSocket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    let watchdogTimer: number | undefined;
    let stableTimer: number | undefined;
    let reconnectAttempts = 0;
    let autoSelected = false;
    let autoDeckSelected = false;

    async function connect() {
      if (cancelled || leavingRef.current) return;
      const localHost =
        window.location.protocol === "http:" &&
        (window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1");
      const supportedPreview =
        window.location.hostname.endsWith(".app.github.dev");
      if (
        !process.env.NEXT_PUBLIC_REALTIME_URL &&
        !localHost &&
        !supportedPreview
      ) {
        setStatus("error");
        setConnectionError(
          "Online rooms are not configured for this site. Please contact the app operator."
        );
        return;
      }
      setStatus(reconnectAttempts === 0 ? "connecting" : "reconnecting");
      setConnectionError(
        reconnectAttempts > 0 ? "Connection lost. Reconnecting…" : null
      );

      try {
        let accessToken: string | undefined;
        let reconnectPlayerId: string | undefined;
        let reconnectToken: string | undefined;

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
                reconnectPlayerId =
                  localStorage.getItem(`mpito_reconnect_id_${roomCode}`) || undefined;
                reconnectToken =
                  localStorage.getItem(`mpito_reconnect_token_${roomCode}`) || undefined;
              } else {
                throw error;
              }
            } else if (data.session) {
              accessToken = data.session.access_token;
            } else {
              throw new Error("Supabase did not return an authenticated session.");
            }
          }
        } else {
          reconnectPlayerId =
            localStorage.getItem(`mpito_reconnect_id_${roomCode}`) || undefined;
          reconnectToken =
            localStorage.getItem(`mpito_reconnect_token_${roomCode}`) || undefined;
        }

        if (cancelled || leavingRef.current) return;
        const selectedAvatar =
          avatarParam || (typeof window !== "undefined" ? getSavedAvatar() : "🦁");
        const ws = new WebSocket(
          buildWebSocketUrl(roomCode, playerName, selectedAvatar)
        );
        activeSocket = ws;
        wsRef.current = ws;
        let lastPongAt = Date.now();
        let terminalAuthError = false;

        const clearSocketTimers = () => {
          if (pingTimer !== undefined) window.clearInterval(pingTimer);
          if (watchdogTimer !== undefined) window.clearInterval(watchdogTimer);
          if (stableTimer !== undefined) window.clearTimeout(stableTimer);
          pingTimer = undefined;
          watchdogTimer = undefined;
          stableTimer = undefined;
        };

        const startHeartbeat = () => {
          lastPongAt = Date.now();
          stableTimer = window.setTimeout(() => {
            reconnectAttempts = 0;
          }, 30_000);
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "PING" }));
            }
          }, 25_000);
          watchdogTimer = window.setInterval(() => {
            if (Date.now() - lastPongAt > 55_000) ws.close();
          }, 5_000);
        };

        ws.onopen = () => {
          ws.send(JSON.stringify({
            type: "AUTH",
            payload: { accessToken, playerId: reconnectPlayerId, reconnectToken },
          }));
        };
        ws.onclose = () => {
          clearSocketTimers();
          if (wsRef.current === ws) wsRef.current = null;
          if (cancelled || leavingRef.current) return;
          if (terminalAuthError) {
            setStatus("error");
            return;
          }
          setStatus("reconnecting");
          setConnectionError("Connection lost. Reconnecting…");
          const delay = Math.min(1_000 * 2 ** reconnectAttempts, 30_000);
          reconnectAttempts += 1;
          reconnectTimer = window.setTimeout(connect, delay);
        };
        ws.onerror = () => {
          if (!cancelled) {
            setConnectionError("The room connection dropped. Reconnecting…");
            ws.close();
          }
        };
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "PONG") {
              lastPongAt = Date.now();
            } else if (data.type === "AUTH_OK") {
              setPlayerId(data.playerId);
              localStorage.setItem(`mpito_reconnect_id_${roomCode}`, data.playerId);
              if (typeof data.reconnectToken === "string") {
                localStorage.setItem(
                  `mpito_reconnect_token_${roomCode}`,
                  data.reconnectToken,
                );
              }
              setStatus("connected");
              setConnectionError(null);
              startHeartbeat();
            } else if (data.type === "AUTH_ERROR") {
              const message =
                data.message || "Supabase authentication failed.";
              terminalAuthError =
                /invalid|expired/i.test(message);
              setStatus("error");
              setConnectionError(message);
            } else if (data.type === "ACTION_ERROR") {
              const message =
                data.message || "The action could not be completed.";
              setMatchError(message);
              showToast(message, "error");
            } else if (data.type === "MATCH_SAVED") {
              setMatchError(null);
              setMatchMessage("Match saved to your leaderboard profile.");
              showToast("Match saved to your leaderboard profile.");
            } else if (data.type === "STATE_SYNC") {
              const nextState = data.state as RoomState;
              const activePlayerId =
                nextState.turnOrder[nextState.currentTurnIndex];
              const previousTurn = lastTurnRef.current;
              if (
                previousTurn &&
                previousTurn.gameType === nextState.gameType &&
                activePlayerId &&
                previousTurn.playerId !== activePlayerId
              ) {
                showToast(
                  `Up next: ${nextState.players[activePlayerId]?.name || "next player"}.`,
                  "info",
                );
              }
              lastTurnRef.current =
                activePlayerId && nextState.gameType !== "lobby"
                  ? {
                      gameType: nextState.gameType,
                      playerId: activePlayerId,
                    }
                  : null;
              setRoomState(nextState);
              const localId =
                typeof data.playerId === "string" ? data.playerId : playerId;
              if (
                !autoSelected &&
                isGameId(requestedGame) &&
                data.state?.gameType === "lobby" &&
                data.state?.players?.[localId]?.isHost
              ) {
                autoSelected = true;
                ws.send(
                  JSON.stringify({
                    type: "SELECT_GAME",
                    payload: { gameType: requestedGame },
                  })
                );
              }
              if (
                !autoDeckSelected &&
                isDeckId(requestedDeck) &&
                (data.state?.gameType === "truth-or-dare" ||
                  data.state?.gameType === "spicy-truth-or-dare") &&
                data.state?.players?.[localId]?.isHost &&
                data.state?.roundData?.deckId !== requestedDeck
              ) {
                autoDeckSelected = true;
                ws.send(
                  JSON.stringify({
                    type: "SELECT_TOD_DECK",
                    payload: { deckId: requestedDeck },
                  })
                );
              }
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
      } catch (error: unknown) {
        if (cancelled || leavingRef.current) return;
        const message =
          error instanceof Error ? error.message : "Could not start the room.";
        if (
          message.includes("not configured for this site") ||
          message.includes("Supabase browser configuration is incomplete")
        ) {
          setStatus("error");
          setConnectionError(message);
          return;
        }
        setStatus("reconnecting");
        setConnectionError("Could not connect. Trying again…");
        const delay = Math.min(1_000 * 2 ** reconnectAttempts, 30_000);
        reconnectAttempts += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      }
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
      if (pingTimer !== undefined) window.clearInterval(pingTimer);
      if (watchdogTimer !== undefined) window.clearInterval(watchdogTimer);
      if (stableTimer !== undefined) window.clearTimeout(stableTimer);
      activeSocket?.close();
      wsRef.current = null;
    };
  }, [
    roomCode,
    playerName,
    avatarParam,
    requestedGame,
    requestedDeck,
    showToast,
  ]);

  const sendAction = (type: string, payload?: Record<string, unknown>) => {
    if (type === "END_MATCH") {
      setMatchError(null);
      setMatchMessage(null);
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
      if (type === "REACTION") play("ding");
      else if (type === "NEXT_TURN") play("pop");
      return true;
    }
    setMatchError("Your room is reconnecting. Please try that action again.");
    return false;
  };

  const leaveRoom = () => {
    setConfirmLeave(false);
    leavingRef.current = true;
    const socket = wsRef.current;
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING)
    ) {
      socket.close(1000, "Leaving room");
    }
    wsRef.current = null;
    router.push("/home");
  };

  const requestLeaveRoom = () => {
    const activeRound = Boolean(
      roomState &&
        roomState.gameType !== "lobby" &&
        roundData.finished !== true,
    );
    if (activeRound) setConfirmLeave(true);
    else leaveRoom();
  };

  const shareInviteLink = async () => {
    const url = `${window.location.origin}/room?code=${roomCode}`;
    setInviteError(null);
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Join my Mpito Fun room",
          text: `Come play with me! Room code: ${roomCode}`,
          url,
        });
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setInviteError("Could not share the invite link. Please copy the room code.");
      }
    }
  };

  const me = roomState?.players[playerId];
  const playerList = Object.values(roomState?.players || {});
  const activePlayerId =
    roomState?.turnOrder[roomState.currentTurnIndex] || playerList[0]?.id || "";
  const activePlayerName =
    roomState?.players[activePlayerId]?.name || "Player";
  const roundData = roomState?.roundData || {};

  useEffect(() => {
    const winnerName =
      typeof roundData.winnerName === "string" ? roundData.winnerName : null;
    const winSignal =
      winnerName ||
      (roundData.solved === true || roundData.finished === true ? "win" : null);
    if (winSignal && winSignal !== lastWinnerRef.current) play("win");
    lastWinnerRef.current = winSignal;
  }, [roundData.winnerName, roundData.solved, roundData.finished, play]);

  const sendReaction = (emoji: string, id: string) => {
    const reaction: ReactionEvent = {
      id,
      playerId,
      playerName: me?.name || playerName,
      emoji,
    };
    if (!sendAction("REACTION", { emoji, id })) return;
    setReactionEvents((events) => [...events, reaction].slice(-24));
  };

  return (
    <main className="mx-auto max-w-md px-5 pb-28 pt-5">
      <header className="mb-4">
        <button
          type="button"
          onClick={requestLeaveRoom}
          className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
      </header>
      <div className="toy-card mb-4 flex items-center justify-between bg-violet-200 p-4">
        <div>
          <span className="text-xs font-black text-indigo-700">ROOM CODE</span>
          <h1 className="text-2xl font-black tracking-widest text-indigo-950">
            {roomCode}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <SoundEffectsToggle />
          <button
            type="button"
            onClick={shareInviteLink}
            className="btn-toy flex items-center gap-1.5 bg-white px-3 py-2 text-xs"
            aria-label="Invite friends to this room"
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? "Ready!" : "Invite Friends"}
          </button>
        </div>
      </div>
      {playerList.length === 1 && (
        <section className="toy-card mb-5 bg-sky-200 p-5 text-center">
          <p className="mb-1 text-3xl" aria-hidden="true">🎈</p>
          <h2 className="text-xl font-black text-indigo-950">
            Waiting for friends
          </h2>
          <p className="mb-3 text-sm font-bold text-indigo-800">
            Share room code <strong className="tracking-widest">{roomCode}</strong> and let the fun begin.
          </p>
          <button
            type="button"
            onClick={shareInviteLink}
            className="btn-toy inline-flex items-center gap-2 bg-amber-300 px-5 py-3"
          >
            <Share2 className="h-4 w-4" /> Share invite
          </button>
        </section>
      )}

      <div className="mb-4 flex items-center justify-between text-xs font-bold text-indigo-700">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {playerList.length} Player{playerList.length === 1 ? "" : "s"}
        </span>
        <span
          role="status"
          className={`rounded-full border-2 border-indigo-900 bg-white px-2.5 py-1 text-[10px] font-black ${
            status === "connected"
              ? "text-emerald-800"
              : status === "error"
                ? "text-rose-800"
                : "text-amber-800"
          }`}
        >
          ●{" "}
          {status === "reconnecting"
            ? "Reconnecting…"
            : status === "connecting"
              ? "Connecting…"
              : status}
        </span>
      </div>

      {connectionError && (
        <p
          className={`toy-card mb-4 p-3 text-xs font-bold ${
            status === "reconnecting"
              ? "bg-amber-100 text-indigo-950"
              : "bg-rose-200 text-rose-900"
          }`}
        >
          {connectionError}
        </p>
      )}
      {inviteError && (
        <p role="alert" className="toy-card mb-4 bg-rose-200 p-3 text-xs font-bold text-rose-900">
          {inviteError}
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
      {confirmLeave && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-indigo-950/70 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-room-title"
            className="toy-card w-full max-w-sm space-y-3 bg-white p-5 text-center"
          >
            <p className="text-5xl" aria-hidden="true">👋</p>
            <h2 id="leave-room-title" className="text-2xl font-black text-indigo-950">
              Leave this room?
            </h2>
            <p className="text-sm font-bold text-indigo-800">
              Your current round will end for you.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLeave(false)}
                className="btn-toy flex items-center justify-center gap-1 bg-emerald-300 px-2 py-3 text-sm"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Stay
              </button>
              <button
                type="button"
                onClick={leaveRoom}
                className="btn-toy flex items-center justify-center gap-1 bg-rose-200 px-2 py-3 text-sm"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Leave
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default function RoomPage() {
  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <main className="mx-auto min-h-screen max-w-md px-5 py-5">
            <Link
              href="/home"
              className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Link>
            <p className="mt-8 text-center text-sm font-bold text-indigo-700">
              Loading Mpito Fun room...
            </p>
          </main>
        }
      >
        <RoomClient />
      </Suspense>
    </ErrorBoundary>
  );
}
