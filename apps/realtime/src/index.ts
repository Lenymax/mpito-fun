import { DurableObject } from "cloudflare:workers";

export interface Env {
  GAME_ROOM: DurableObjectNamespace<GameRoom>;
  SPIN_REWARD: DurableObjectNamespace<SpinReward>;
  SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface Player {
  id: string;
  userId: string | null;
  name: string;
  avatar: string;
  score: number;
  streak: number;
  isHost: boolean;
}

interface RoomState {
  app: "mpito-fun";
  roomCode: string;
  gameType:
    | "lobby"
    | "truth-or-dare"
    | "spicy-truth-or-dare"
    | "luna-basic"
    | "hint-rush"
    | "couples-sync"
    | "charades"
    | "color-clash"
    | "ludo"
    | "dice";
  players: Record<string, Player>;
  turnOrder: string[];
  currentTurnIndex: number;
  turnEndsAt?: number;
  roundData: Record<string, unknown>;
  matchId?: string | null;
  matchRecorded?: boolean;
}

interface SocketAttachment {
  playerId?: string;
  userId?: string | null;
  playerName: string;
  avatar?: string;
  authenticated?: boolean;
}

const AVATARS = [
  "🦁", "🐼", "🦊", "🐸", "🦄", "🐙",
  "🚀", "👑", "😎", "🤖", "🐱", "🦋",
];
const REACTIONS = ["😂", "🔥", "👏", "😱", "💀", "🎉"];
const TURN_DURATION_MS = 30_000;
const CHARADES_TURN_DURATION_MS = 60_000;
const MAX_PLAYER_SCORE = 1_000_000;
const HINT_WORDS = [
  { word: "MATATU", category: "Transport" },
  { word: "SUNGLASSES", category: "Everyday" },
  { word: "KARAOKE", category: "Hangout" },
  { word: "CHAPATI", category: "Food" },
  { word: "BONFIRE", category: "Outdoor" },
  { word: "SELFIE", category: "Social" },
  { word: "UMBRELLA", category: "Weather" },
  { word: "FOOTBALL", category: "Sports" },
];
const COUPLES_PROMPTS = [
  "Who is more likely to say 'we have food at home'?",
  "What is our ideal lazy Sunday activity?",
  "Who takes longer to get ready before going out?",
  "If we booked a surprise weekend trip tomorrow, beach or mountains?",
  "Who is better at keeping a straight face during an inside joke?",
  "What snack do we always end up sharing (even if one of us says we don't want any)?",
];

function normalizeAnswer(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function matchesAnswer(guess: string, answer: string) {
  const left = normalizeAnswer(guess);
  const right = normalizeAnswer(answer);
  if (!left || !right) return false;
  if (left === right) return true;
  if (
    Math.abs(left.length - right.length) > 1 ||
    Math.min(left.length, right.length) < 5
  ) {
    return false;
  }

  let leftIndex = 0;
  let rightIndex = 0;
  let differences = 0;
  while (leftIndex < left.length && rightIndex < right.length) {
    if (left[leftIndex] === right[rightIndex]) {
      leftIndex += 1;
      rightIndex += 1;
      continue;
    }
    differences += 1;
    if (differences > 1) return false;
    if (left.length > right.length) leftIndex += 1;
    else if (right.length > left.length) rightIndex += 1;
    else {
      leftIndex += 1;
      rightIndex += 1;
    }
  }
  return differences + (left.length - leftIndex) + (right.length - rightIndex) <= 1;
}

function corsHeaders(request: Request) {
  const headers = new Headers();
  const origin = request.headers.get("Origin");
  if (origin && isAllowedOrigin(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.append("Vary", "Origin");
  }
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

function isAllowedOrigin(origin: string) {
  try {
    const url = new URL(origin);
    return (
      url.origin === "https://mpito-fun.pages.dev" ||
      (url.protocol === "https:" &&
        url.hostname.endsWith(".app.github.dev")) ||
      url.origin === "http://localhost:3000"
    );
  } catch {
    return false;
  }
}

function withCors(request: Request, response: Response) {
  const headers = corsHeaders(request);
  response.headers.forEach((value, key) => {
    if (!headers.has(key)) headers.set(key, value);
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function addScore(player: Player, points: number) {
  player.score = Math.min(MAX_PLAYER_SCORE, player.score + points);
}

const GAME_TYPES = [
  "truth-or-dare",
  "spicy-truth-or-dare",
  "luna-basic",
  "hint-rush",
  "couples-sync",
  "charades",
  "color-clash",
  "ludo",
  "dice",
] as const;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return withCors(request, new Response(null, { status: 204 }));
    }

    if (url.pathname === "/health") {
      return withCors(request, new Response("mpito-realtime ok", { status: 200 }));
    }

    if (url.pathname === "/api/spin") {
      if (request.method !== "POST") {
        return withCors(request, new Response("Method not allowed", {
          status: 405,
          headers: { Allow: "POST" },
        }));
      }

      const authorization = request.headers.get("Authorization") || "";
      const token = authorization.match(/^Bearer (.+)$/i)?.[1];
      if (!token) {
        return withCors(request,
          new Response("Authentication required", { status: 401 })
        );
      }

      let body: { userId?: unknown };
      try {
        body = (await request.json()) as { userId?: unknown };
      } catch {
        return withCors(request, new Response("Invalid JSON body", { status: 400 }));
      }

      if (
        typeof body.userId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          body.userId
        )
      ) {
        return withCors(request,
          new Response("A valid userId is required", { status: 400 })
        );
      }

      try {
        const verifiedUserId = await verifySupabaseUser(env, token);
        if (!verifiedUserId || verifiedUserId !== body.userId) {
          return withCors(request,
            new Response("Invalid Supabase session", { status: 401 })
          );
        }
      } catch (error) {
        console.error("Failed to validate spin session", error);
        return withCors(request,
          new Response("Authentication is temporarily unavailable", {
            status: 503,
          })
        );
      }

      const stub = env.SPIN_REWARD.get(
        env.SPIN_REWARD.idFromName(body.userId)
      );
      return withCors(request,
        await stub.fetch("https://spin-reward.internal/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: body.userId }),
        })
      );
    }

    // Route: /room/:code (e.g., /room/MP42)
    const match = url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/i);
    if (!match) {
      return withCors(request, new Response("Mpito Fun Realtime: Use /room/<CODE>", {
        status: 404,
      }));
    }

    const roomCode = match[1].toUpperCase();
    const id = env.GAME_ROOM.idFromName(roomCode);
    const stub = env.GAME_ROOM.get(id);

    const response = await stub.fetch(request);
    return request.headers.get("Upgrade") === "websocket"
      ? response
      : withCors(request, response);
  },
};

export class GameRoom extends DurableObject<Env> {
  private state: RoomState | null = null;

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const url = new URL(request.url);
    const roomCode = url.pathname.split("/").pop()?.toUpperCase() || "ROOM";
    const playerName =
      url.searchParams.get("name")?.trim().slice(0, 20) || "Guest";
    const requestedAvatar = url.searchParams.get("avatar");
    const avatar = AVATARS.includes(requestedAvatar || "")
      ? requestedAvatar!
      : AVATARS[0];
    const requestedPlayerId = url.searchParams.get("playerId") || "";
    const playerId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      requestedPlayerId
    )
      ? requestedPlayerId
      : crypto.randomUUID();

    await this.ensureState(roomCode);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.serializeAttachment({
      playerId,
      playerName,
      avatar,
      authenticated: false,
    } satisfies SocketAttachment);
    this.ctx.acceptWebSocket(server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, rawMessage: string | ArrayBuffer) {
    if (typeof rawMessage !== "string") return;
    await this.ensureState("ROOM");

    let msg: { type: string; payload?: Record<string, unknown> };
    try {
      msg = JSON.parse(rawMessage);
    } catch {
      return;
    }

    const attachment = ws.deserializeAttachment() as SocketAttachment | null;
    const attachedPlayerId = attachment?.playerId;
    if (
      !attachment ||
      typeof attachedPlayerId !== "string" ||
      attachment.authenticated !== true
    ) {
      await this.authenticateSocket(ws, attachment, msg);
      return;
    }

    const meta: SocketAttachment & { playerId: string } = {
      ...attachment,
      playerId: attachedPlayerId,
    };
    const player = this.state!.players[meta.playerId];
    if (!player) return;

    switch (msg.type) {
      case "SELECT_GAME": {
        if (!player.isHost) return;
        const game = GAME_TYPES.find(
          (candidate) => candidate === msg.payload?.gameType
        );
        if (game) {
          this.state!.gameType = game;
          this.state!.roundData = {};
          this.state!.currentTurnIndex = 0;
          this.state!.turnEndsAt =
            game === "charades"
              ? undefined
              : Date.now() + TURN_DURATION_MS;
          this.state!.matchId = null;
          this.state!.matchRecorded = false;
          if (game === "charades") {
            await this.ctx.storage.deleteAlarm();
          } else {
            await this.ctx.storage.setAlarm(this.state!.turnEndsAt!);
          }
        }
        break;
      }

      case "REACTION": {
        const emoji = msg.payload?.emoji;
        if (typeof emoji !== "string" || !REACTIONS.includes(emoji)) return;
        const requestedId = msg.payload?.id;
        const id =
          typeof requestedId === "string" &&
          /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(
            requestedId
          )
            ? requestedId
            : crypto.randomUUID();
        const event = JSON.stringify({
          type: "REACTION_EVENT",
          playerId: meta.playerId,
          playerName: player.name,
          emoji,
          id,
        });
        for (const socket of this.ctx.getWebSockets()) {
          try {
            socket.send(event);
          } catch {
            // Ignore closed sockets.
          }
        }
        return;
      }

      case "COUPLES_START": {
        if (
          this.state!.gameType !== "couples-sync" ||
          !player.isHost
        ) {
          return;
        }
        const prompt =
          COUPLES_PROMPTS[Math.floor(Math.random() * COUPLES_PROMPTS.length)];
        this.state!.roundData = {
          prompt,
          answers: {},
          answeredPlayerIds: [],
          revealed: false,
        };
        break;
      }

      case "COUPLES_REVEAL": {
        const round = this.state!.roundData;
        if (
          this.state!.gameType !== "couples-sync" ||
          !player.isHost ||
          typeof round.prompt !== "string" ||
          round.revealed === true
        ) {
          return;
        }
        const answers = (round.answers as Record<string, string>) || {};
        const values = this.state!.turnOrder.map((id) =>
          typeof answers[id] === "string" ? answers[id].trim().toLowerCase() : ""
        );
        const matched =
          values.length >= 2 &&
          values.every((answer) => answer.length > 0) &&
          new Set(values).size === 1;
        if (matched) {
          for (const id of this.state!.turnOrder) {
            const participant = this.state!.players[id];
            if (participant) addScore(participant, 15);
          }
        }
        this.state!.roundData = { ...round, revealed: true };
        break;
      }

      case "HINT_RUSH_START": {
        const clueGiverId = this.state!.turnOrder[this.state!.currentTurnIndex];
        if (
          this.state!.gameType !== "hint-rush" ||
          (!player.isHost && clueGiverId !== meta.playerId) ||
          typeof this.state!.roundData.word === "string"
        ) {
          return;
        }
        const pick = HINT_WORDS[Math.floor(Math.random() * HINT_WORDS.length)];
        this.state!.roundData = {
          word: pick.word,
          category: pick.category,
          hints: [],
          winnerName: "",
        };
        this.state!.turnEndsAt = Date.now() + TURN_DURATION_MS;
        await this.ctx.storage.setAlarm(this.state!.turnEndsAt);
        break;
      }

      case "HINT_RUSH_HINT": {
        const round = this.state!.roundData;
        const clueGiverId = this.state!.turnOrder[this.state!.currentTurnIndex];
        const hint = String(msg.payload?.hint ?? "").trim().slice(0, 100);
        const hints = Array.isArray(round.hints)
          ? round.hints.filter((value): value is string => typeof value === "string")
          : [];
        if (
          this.state!.gameType !== "hint-rush" ||
          clueGiverId !== meta.playerId ||
          typeof round.word !== "string" ||
          round.winnerName ||
          !hint ||
          hints.length >= 12 ||
          (this.state!.turnEndsAt !== undefined &&
            this.state!.turnEndsAt <= Date.now())
        ) {
          return;
        }
        this.state!.roundData = { ...round, hints: [...hints, hint] };
        break;
      }

      case "GUESS_WORD": {
        const round = this.state!.roundData;
        const clueGiverId = this.state!.turnOrder[this.state!.currentTurnIndex];
        const guess = String(msg.payload?.guess ?? "").trim().slice(0, 100);
        if (
          this.state!.gameType !== "hint-rush" ||
          !guess ||
          clueGiverId === meta.playerId ||
          typeof round.word !== "string" ||
          round.winnerName ||
          (this.state!.turnEndsAt !== undefined &&
            this.state!.turnEndsAt <= Date.now())
        ) {
          return;
        }
        if (matchesAnswer(guess, round.word)) {
          const clueGiver = this.state!.players[clueGiverId];
          addScore(player, 20);
          if (clueGiver) addScore(clueGiver, 10);
          this.state!.roundData = {
            ...round,
            winnerId: player.id,
            winnerName: player.name,
          };
          this.state!.turnEndsAt = undefined;
          await this.ctx.storage.deleteAlarm();
        } else {
          this.state!.roundData = {
            ...round,
            latestGuess: guess,
            guessBy: player.name,
          };
        }
        break;
      }

      case "COMPLETE_TOD": {
        const round = this.state!.roundData;
        const activePlayerId =
          this.state!.turnOrder[this.state!.currentTurnIndex];
        if (
          (this.state!.gameType !== "truth-or-dare" &&
            this.state!.gameType !== "spicy-truth-or-dare") ||
          (!player.isHost && activePlayerId !== meta.playerId) ||
          typeof round.prompt !== "string"
        ) {
          return;
        }
        if (msg.payload?.completed === true) {
          const activePlayer = this.state!.players[activePlayerId];
          if (activePlayer) addScore(activePlayer, 10);
        }
        const total = this.state!.turnOrder.length;
        if (total > 0) {
          this.state!.currentTurnIndex =
            (this.state!.currentTurnIndex + 1) % total;
        }
        this.state!.roundData = {
          deckId: round.deckId,
          usedPromptIds: round.usedPromptIds || {},
          customCards: round.customCards || [],
        };
        this.state!.turnEndsAt = Date.now() + TURN_DURATION_MS;
        await this.ctx.storage.setAlarm(this.state!.turnEndsAt);
        break;
      }

      case "SET_ROUND_DATA": {
        const patch = msg.payload?.roundData as Record<string, unknown> | undefined;
        if (
          patch &&
          this.state!.gameType !== "couples-sync" &&
          this.state!.gameType !== "hint-rush"
        ) {
          if (
            this.state!.gameType === "charades" &&
            "cardId" in patch &&
            (this.state!.turnOrder[this.state!.currentTurnIndex] !== meta.playerId ||
              typeof patch.cardId !== "string" ||
              typeof patch.answer !== "string" ||
              patch.actorId !== meta.playerId)
          ) {
            return;
          }
          const safePatch = { ...patch };
          delete safePatch.finished;
          if (this.state!.gameType === "charades" && "cardId" in safePatch) {
            safePatch.endsAt = Date.now() + CHARADES_TURN_DURATION_MS;
          }
          this.state!.roundData = { ...this.state!.roundData, ...safePatch };
          if (
            this.state!.gameType === "charades" &&
            typeof safePatch.endsAt === "number" &&
            Number.isFinite(safePatch.endsAt)
          ) {
            this.state!.turnEndsAt = safePatch.endsAt;
            await this.ctx.storage.setAlarm(safePatch.endsAt);
          }
        }
        break;
      }

      case "CHARADES_GUESS": {
        const round = this.state!.roundData;
        const guess = String(msg.payload?.guess ?? "").trim().slice(0, 100);
        const actorId = round.actorId;
        if (
          this.state!.gameType !== "charades" ||
          !guess ||
          typeof actorId !== "string" ||
          actorId === meta.playerId ||
          round.solved === true ||
          round.timeUp === true ||
          (typeof round.endsAt === "number" && round.endsAt <= Date.now())
        ) {
          return;
        }

        const answer = typeof round.answer === "string" ? round.answer : "";
        const altWords = Array.isArray(round.altWords)
          ? round.altWords.filter((word): word is string => typeof word === "string")
          : [];
        const isCorrect = [answer, ...altWords].some((word) =>
          matchesAnswer(guess, word)
        );
        this.state!.roundData = {
          ...round,
          latestGuess: guess,
          guessBy: player.name,
          ...(isCorrect
            ? {
                solved: true,
                winnerId: meta.playerId,
                winnerName: player.name,
              }
            : {}),
        };
        if (isCorrect) {
          addScore(player, 20);
          const actor = this.state!.players[actorId];
          if (actor) addScore(actor, 10);
          this.state!.turnEndsAt = undefined;
          await this.ctx.storage.deleteAlarm();
        }
        break;
      }

      case "CHARADES_ACTOR_GOT_IT": {
        const round = this.state!.roundData;
        if (
          this.state!.gameType !== "charades" ||
          round.actorId !== meta.playerId ||
          round.solved === true ||
          round.timeUp === true ||
          (typeof round.endsAt === "number" && round.endsAt <= Date.now())
        ) {
          return;
        }
        addScore(player, 10);
        this.state!.roundData = {
          ...round,
          solved: true,
          actorClaimed: true,
        };
        this.state!.turnEndsAt = undefined;
        await this.ctx.storage.deleteAlarm();
        break;
      }

      case "SUBMIT_ANSWER": {
        if (
          this.state!.gameType !== "couples-sync" ||
          this.state!.roundData.revealed === true ||
          typeof this.state!.roundData.prompt !== "string"
        ) {
          return;
        }
        const answer = String(msg.payload?.answer ?? "").trim().slice(0, 100);
        if (!answer) return;
        const existing =
          (this.state!.roundData.answers as Record<string, string>) || {};
        if (meta.playerId in existing) return;
        const answers = { ...existing, [meta.playerId]: answer };
        this.state!.roundData = {
          ...this.state!.roundData,
          answers,
          answeredPlayerIds: Object.keys(answers),
        };
        break;
      }

      case "NEXT_TURN": {
        if (this.state!.roundData.finished) return;
        if (this.state!.gameType === "couples-sync") return;
        if (
          this.state!.gameType === "hint-rush" &&
          (!this.state!.roundData.winnerName ||
            (!player.isHost &&
              this.state!.turnOrder[this.state!.currentTurnIndex] !==
                meta.playerId))
        ) {
          return;
        }
        if (
          this.state!.gameType === "charades" &&
          ((this.state!.roundData.solved !== true &&
            this.state!.roundData.timeUp !== true) ||
            (!player.isHost &&
              this.state!.roundData.actorId !== meta.playerId))
        ) {
          return;
        }
        const total = this.state!.turnOrder.length;
        if (total > 0) {
          this.state!.currentTurnIndex =
            (this.state!.currentTurnIndex + 1) % total;
          if (this.state!.gameType === "charades") {
            this.state!.turnEndsAt = undefined;
            await this.ctx.storage.deleteAlarm();
          } else {
            this.state!.turnEndsAt = Date.now() + TURN_DURATION_MS;
            await this.ctx.storage.setAlarm(this.state!.turnEndsAt);
          }
        }
        if (this.state!.gameType === "hint-rush") {
          this.state!.roundData = {};
        } else if (msg.payload?.roundData) {
          const nextRoundData = {
            ...(msg.payload.roundData as Record<string, unknown>),
          };
          delete nextRoundData.finished;
          this.state!.roundData = nextRoundData;
        }
        break;
      }

      case "FINISH_ROUND": {
        if (!player.isHost || this.state!.roundData.finished) return;
        const requestedWinnerId = msg.payload?.winnerId;
        const winnerId =
          typeof requestedWinnerId === "string" &&
          this.state!.players[requestedWinnerId]
            ? requestedWinnerId
            : this.getUniqueLeaderId();
        for (const candidate of Object.values(this.state!.players)) {
          candidate.streak = candidate.id === winnerId ? candidate.streak + 1 : 0;
        }
        this.state!.roundData = { ...this.state!.roundData, finished: true };
        this.state!.turnEndsAt = undefined;
        await this.ctx.storage.deleteAlarm();
        break;
      }

      case "REMATCH": {
        if (!player.isHost || !this.state!.roundData.finished) return;
        for (const candidate of Object.values(this.state!.players)) {
          candidate.score = 0;
        }
        this.state!.roundData = {};
        this.state!.currentTurnIndex = 0;
        this.state!.matchId = null;
        this.state!.matchRecorded = false;
        this.state!.turnEndsAt = Date.now() + TURN_DURATION_MS;
        await this.ctx.storage.setAlarm(this.state!.turnEndsAt);
        break;
      }

      case "END_MATCH": {
        if (!player.isHost || this.state!.gameType === "lobby") return;
        if (this.state!.matchRecorded) {
          ws.send(JSON.stringify({ type: "MATCH_SAVED" }));
          return;
        }

        this.state!.matchId ??= crypto.randomUUID();
        await this.ctx.storage.put("room", this.state);
        try {
          await recordMatch(this.env, this.state!);
          this.state!.matchRecorded = true;
          await this.saveAndBroadcast();
          ws.send(JSON.stringify({ type: "MATCH_SAVED" }));
        } catch (error) {
          console.error("Failed to save match to Supabase", error);
          ws.send(
            JSON.stringify({
              type: "ACTION_ERROR",
              message:
                error instanceof MatchSaveError
                  ? error.clientMessage
                  : "Could not contact Supabase to save this match. Check the Worker logs and try again.",
            })
          );
        }
        return;
      }

      case "RESET_TO_LOBBY": {
        if (!player.isHost) return;
        this.state!.gameType = "lobby";
        this.state!.roundData = {};
        this.state!.matchId = null;
        this.state!.matchRecorded = false;
        this.state!.turnEndsAt = undefined;
        await this.ctx.storage.deleteAlarm();
        break;
      }

      case "PING": {
        ws.send(JSON.stringify({ type: "PONG" }));
        return;
      }
    }

    await this.saveAndBroadcast();
  }

  async webSocketClose(ws: WebSocket) {
    await this.ensureState("ROOM");
    const meta = ws.deserializeAttachment() as SocketAttachment | null;
    if (!meta?.playerId || meta.authenticated !== true) return;

    const samePlayerConnected = this.ctx
      .getWebSockets()
      .some((socket) => {
        if (socket === ws) return false;
        const attachment = socket.deserializeAttachment() as
          | SocketAttachment
          | null;
        return attachment?.playerId === meta.playerId;
      });
    if (samePlayerConnected) return;

    const wasHost = this.state!.players[meta.playerId]?.isHost;
    delete this.state!.players[meta.playerId];
    this.state!.turnOrder = this.state!.turnOrder.filter(
      (id) => id !== meta.playerId
    );

    if (wasHost && this.state!.turnOrder.length > 0) {
      const nextHostId = this.state!.turnOrder[0];
      if (this.state!.players[nextHostId]) {
        this.state!.players[nextHostId].isHost = true;
      }
    }

    await this.saveAndBroadcast();
  }

  async alarm() {
    await this.ensureState("ROOM");
    const endsAt = this.state!.turnEndsAt;
    if (!endsAt || this.state!.roundData.finished) return;
    if (endsAt > Date.now()) {
      await this.ctx.storage.setAlarm(endsAt);
      return;
    }

    if (this.state!.gameType === "charades") {
      if (this.state!.roundData.solved !== true) {
        this.state!.roundData = { ...this.state!.roundData, timeUp: true };
      }
      this.state!.turnEndsAt = undefined;
      await this.ctx.storage.deleteAlarm();
      await this.saveAndBroadcast();
      return;
    }

    const total = this.state!.turnOrder.length;
    if (total > 0) {
      this.state!.currentTurnIndex =
        (this.state!.currentTurnIndex + 1) % total;
      if (this.state!.gameType === "hint-rush") {
        this.state!.roundData = {};
      }
      this.state!.turnEndsAt = Date.now() + TURN_DURATION_MS;
      await this.ctx.storage.setAlarm(this.state!.turnEndsAt);
    } else {
      this.state!.turnEndsAt = undefined;
      await this.ctx.storage.deleteAlarm();
    }
    await this.saveAndBroadcast();
  }

  private async ensureState(roomCode: string) {
    if (this.state) return;
    const stored = await this.ctx.storage.get<RoomState>("room");
    this.state = stored ?? {
      app: "mpito-fun",
      roomCode,
      gameType: "lobby",
      players: {},
      turnOrder: [],
      currentTurnIndex: 0,
      roundData: {},
      turnEndsAt: undefined,
      matchId: null,
      matchRecorded: false,
    };
  }

  private async authenticateSocket(
    ws: WebSocket,
    attachment: SocketAttachment | null,
    msg: { type: string; payload?: Record<string, unknown> }
  ) {
    if (msg.type !== "AUTH") {
      ws.close(1008, "Authenticate before sending actions");
      return;
    }

    const accessToken = msg.payload?.accessToken;
    if (accessToken !== undefined && typeof accessToken !== "string") {
      ws.close(1008, "Invalid authentication token");
      return;
    }

    let userId: string | null = null;
    if (accessToken) {
      try {
        userId = await verifySupabaseUser(this.env, accessToken);
      } catch (error) {
        console.error("Failed to validate Supabase access token", error);
        ws.send(
          JSON.stringify({
            type: "AUTH_ERROR",
            message: "Could not verify Supabase session.",
          })
        );
        ws.close(1011, "Authentication unavailable");
        return;
      }

      if (!userId) {
        ws.send(
          JSON.stringify({
            type: "AUTH_ERROR",
            message: "Supabase session is invalid or expired.",
          })
        );
        ws.close(1008, "Invalid Supabase session");
        return;
      }
    }

    const playerId = userId || attachment?.playerId || crypto.randomUUID();
    const playerName = attachment?.playerName || "Guest";
    const avatar = AVATARS.includes(attachment?.avatar || "")
      ? attachment!.avatar!
      : AVATARS[0];
    const isFirstPlayer = Object.keys(this.state!.players).length === 0;
    ws.serializeAttachment({
      playerId,
      userId,
      playerName,
      avatar,
      authenticated: true,
    } satisfies SocketAttachment);
    this.state!.players[playerId] = {
      id: playerId,
      userId,
      name: playerName,
      avatar,
      score: this.state!.players[playerId]?.score || 0,
      streak: this.state!.players[playerId]?.streak || 0,
      isHost: this.state!.players[playerId]?.isHost ?? isFirstPlayer,
    };
    if (!this.state!.turnOrder.includes(playerId)) {
      this.state!.turnOrder.push(playerId);
    }

    ws.send(JSON.stringify({ type: "AUTH_OK", playerId }));
    await this.saveAndBroadcast();
  }

  private async saveAndBroadcast() {
    if (!this.state) return;
    await this.ctx.storage.put("room", this.state);
    for (const socket of this.ctx.getWebSockets()) {
      try {
        const attachment = socket.deserializeAttachment() as SocketAttachment | null;
        if (attachment?.authenticated !== true) continue;
        const state = { ...this.state, roundData: { ...this.state.roundData } };
        if (
          state.gameType === "charades" &&
          state.roundData.solved !== true &&
          attachment?.playerId !== state.roundData.actorId
        ) {
          delete state.roundData.cardId;
          delete state.roundData.answer;
          delete state.roundData.visualType;
          delete state.roundData.altWords;
          delete state.roundData.difficulty;
        }
        if (
          state.gameType === "couples-sync" &&
          state.roundData.revealed !== true
        ) {
          const answers =
            (state.roundData.answers as Record<string, string>) || {};
          const playerId = attachment?.playerId;
          state.roundData.answeredPlayerIds = Object.keys(answers);
          state.roundData.answers =
            playerId && playerId in answers
              ? { [playerId]: answers[playerId] }
              : {};
        }
        if (
          state.gameType === "hint-rush" &&
          !state.roundData.winnerName &&
          attachment?.playerId !==
            state.turnOrder[state.currentTurnIndex]
        ) {
          delete state.roundData.word;
        }
        socket.send(JSON.stringify({ type: "STATE_SYNC", state }));
      } catch {
        // Ignore closed sockets
      }
    }
  }

  private getUniqueLeaderId(): string | undefined {
    const players = Object.values(this.state!.players);
    if (players.length === 0) return undefined;
    const maxScore = Math.max(...players.map((candidate) => candidate.score));
    const leaders = players.filter((candidate) => candidate.score === maxScore);
    return maxScore > 0 && leaders.length === 1 ? leaders[0].id : undefined;
  }
}

export class SpinReward extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    const { userId } = (await request.json()) as { userId: string };
    const now = Date.now();
    const cooldownMs = 24 * 60 * 60 * 1000;
    const claimed = await this.ctx.blockConcurrencyWhile(async () => {
      const lastSpinAt = await this.ctx.storage.get<number>("lastSpinAt");
      if (lastSpinAt && now - lastSpinAt < cooldownMs) return false;
      await this.ctx.storage.put("lastSpinAt", now);
      return true;
    });
    if (!claimed) {
      return Response.json(
        { error: "A spin is already claimed for today." },
        { status: 429 }
      );
    }

    const reward = [10, 20, 30, 50, 75, 100][
      Math.floor(Math.random() * 6)
    ];

    try {
      const supabaseUrl = getSupabaseUrl(this.env);
      if (!supabaseUrl || !this.env.SUPABASE_SERVICE_ROLE_KEY) {
        throw new Error("Supabase Worker secrets are not configured.");
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/rpc/adjust_coins`,
        {
          method: "POST",
          headers: {
            apikey: this.env.SUPABASE_SERVICE_ROLE_KEY,
            ...(this.env.SUPABASE_SERVICE_ROLE_KEY.startsWith("sb_secret_")
              ? {}
              : { Authorization: `Bearer ${this.env.SUPABASE_SERVICE_ROLE_KEY}` }),
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({ p_user_id: userId, p_amount: reward }),
        }
      );
      if (!response.ok) {
        throw new Error(
          `Supabase returned ${response.status}: ${await response.text()}`
        );
      }
    } catch (error) {
      await this.ctx.storage.delete("lastSpinAt");
      console.error("Failed to award daily spin coins", error);
      return Response.json(
        { error: "The coin reward could not be applied. Please try again." },
        { status: 502 }
      );
    }

    return Response.json({ reward });
  }
}

async function verifySupabaseUser(
  env: Env,
  accessToken: string
): Promise<string | null> {
  const supabaseUrl = getSupabaseUrl(env);
  if (!supabaseUrl || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase Worker secrets are not configured.");
  }

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) {
    throw new Error(`Supabase Auth returned ${response.status}.`);
  }

  const user = (await response.json()) as { id?: unknown };
  return typeof user.id === "string" ? user.id : null;
}

function getSupabaseUrl(env: Env) {
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  return url?.replace(/\/+$/, "");
}

class MatchSaveError extends Error {
  constructor(
    message: string,
    readonly clientMessage: string,
  ) {
    super(message);
    this.name = "MatchSaveError";
  }
}

async function recordMatch(env: Env, state: RoomState) {
  const supabaseUrl = getSupabaseUrl(env);
  if (!supabaseUrl) {
    throw new MatchSaveError(
      "Supabase URL is not configured.",
      "Match saving is not configured. Set SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL in the Worker.",
    );
  }
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new MatchSaveError(
      "SUPABASE_SERVICE_ROLE_KEY is not configured.",
      "Match saving is not configured. Set SUPABASE_SERVICE_ROLE_KEY as a Cloudflare Worker secret.",
    );
  }

  const players = Object.values(state.players);
  const eligiblePlayers = players.filter((player) => player.userId);
  if (eligiblePlayers.length === 0) {
    throw new MatchSaveError(
      "No authenticated players are available to record.",
      "No signed-in players are in this room. Sign in before joining, or enable Supabase Anonymous Sign-Ins to save matches to the leaderboard. Guest play still works.",
    );
  }

  const maxScore = Math.max(...eligiblePlayers.map((player) => player.score));
  const winners = eligiblePlayers.filter((player) => player.score === maxScore);
  const winner = maxScore > 0 && winners.length === 1 ? winners[0] : undefined;

  const response = await fetch(
    `${supabaseUrl}/rest/v1/rpc/record_game_match`,
    {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        ...(env.SUPABASE_SERVICE_ROLE_KEY.startsWith("sb_secret_")
          ? {}
          : { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` }),
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        p_match_id: state.matchId,
        p_room_code: state.roomCode,
        p_game_type: state.gameType,
        p_winner_id: winner?.userId ?? null,
        p_participants: eligiblePlayers.map((player) => ({
          user_id: player.userId,
          score: player.score,
        })),
      }),
    }
  );

  if (!response.ok) {
    const responseBody = await response.text();
    const diagnostic = `Supabase returned ${response.status}: ${responseBody}`;
    if (
      response.status === 404 ||
      /PGRST202|record_game_match|function .* does not exist/i.test(
        responseBody,
      )
    ) {
      throw new MatchSaveError(
        diagnostic,
        "Supabase match-saving functions are missing. Apply the match and game-type migrations, then retry.",
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new MatchSaveError(
        diagnostic,
        "Supabase rejected the Worker key. Verify SUPABASE_SERVICE_ROLE_KEY in Cloudflare Worker secrets.",
      );
    }
    if (
      /Unsupported game type|game_matches_game_type_check|23514/i.test(
        responseBody,
      )
    ) {
      throw new MatchSaveError(
        diagnostic,
        "This game is not enabled for match saving yet. Apply the latest game-type migration in Supabase.",
      );
    }
    throw new MatchSaveError(
      diagnostic,
      "Supabase rejected this match. Confirm the database migrations are applied and check the Worker logs.",
    );
  }
}