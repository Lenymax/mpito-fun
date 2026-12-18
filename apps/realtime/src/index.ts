import { DurableObject } from "cloudflare:workers";

export interface Env {
  GAME_ROOM: DurableObjectNamespace<GameRoom>;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface Player {
  id: string;
  userId: string | null;
  name: string;
  score: number;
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
    | "color-clash"
    | "ludo"
    | "dice";
  players: Record<string, Player>;
  turnOrder: string[];
  currentTurnIndex: number;
  roundData: Record<string, unknown>;
  matchId?: string | null;
  matchRecorded?: boolean;
}

interface SocketAttachment {
  playerId?: string;
  userId?: string | null;
  playerName: string;
}

const GAME_TYPES = [
  "truth-or-dare",
  "spicy-truth-or-dare",
  "luna-basic",
  "hint-rush",
  "couples-sync",
  "color-clash",
  "ludo",
  "dice",
] as const;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return new Response("mpito-realtime ok", { status: 200 });
    }

    // Route: /room/:code (e.g., /room/MP42)
    const match = url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/i);
    if (!match) {
      return new Response("Mpito Fun Realtime: Use /room/<CODE>", {
        status: 404,
      });
    }

    const roomCode = match[1].toUpperCase();
    const id = env.GAME_ROOM.idFromName(roomCode);
    const stub = env.GAME_ROOM.get(id);

    return stub.fetch(request);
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
    const requestedPlayerId = url.searchParams.get("playerId") || "";
    const playerId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      requestedPlayerId
    )
      ? requestedPlayerId
      : crypto.randomUUID();

    await this.ensureState(roomCode);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.serializeAttachment({ playerId, playerName } satisfies SocketAttachment);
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
    if (!attachment || typeof attachedPlayerId !== "string") {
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
          this.state!.matchId = null;
          this.state!.matchRecorded = false;
        }
        break;
      }

      case "SET_ROUND_DATA": {
        const patch = msg.payload?.roundData as Record<string, unknown> | undefined;
        if (patch) {
          this.state!.roundData = { ...this.state!.roundData, ...patch };
        }
        break;
      }

      case "SUBMIT_ANSWER": {
        const answer = String(msg.payload?.answer ?? "").slice(0, 140);
        const existing =
          (this.state!.roundData.answers as Record<string, string>) || {};
        this.state!.roundData = {
          ...this.state!.roundData,
          answers: { ...existing, [meta.playerId]: answer },
        };
        break;
      }

      case "NEXT_TURN": {
        const total = this.state!.turnOrder.length;
        if (total > 0) {
          this.state!.currentTurnIndex =
            (this.state!.currentTurnIndex + 1) % total;
        }
        if (msg.payload?.roundData) {
          this.state!.roundData = msg.payload.roundData as Record<
            string,
            unknown
          >;
        }
        break;
      }

      case "ADD_SCORE": {
        const targetId = (msg.payload?.playerId as string) || meta.playerId;
        const points = Number(msg.payload?.points || 0);
        if (
          this.state!.players[targetId] &&
          (targetId === meta.playerId || player.isHost) &&
          Number.isSafeInteger(points) &&
          points >= 0 &&
          points <= 20
        ) {
          this.state!.players[targetId].score += points;
        }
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
              message: "Match could not be saved. Check Worker configuration and retry.",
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
    if (!meta?.playerId) return;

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
    const isFirstPlayer = Object.keys(this.state!.players).length === 0;
    ws.serializeAttachment({ playerId, userId, playerName } satisfies SocketAttachment);
    this.state!.players[playerId] = {
      id: playerId,
      userId,
      name: playerName,
      score: this.state!.players[playerId]?.score || 0,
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
    const payload = JSON.stringify({ type: "STATE_SYNC", state: this.state });
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(payload);
      } catch {
        // Ignore closed sockets
      }
    }
  }
}

async function verifySupabaseUser(
  env: Env,
  accessToken: string
): Promise<string | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase Worker secrets are not configured.");
  }

  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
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

async function recordMatch(env: Env, state: RoomState) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase Worker secrets are not configured.");
  }

  const players = Object.values(state.players);
  const eligiblePlayers = players.filter((player) => player.userId);
  if (eligiblePlayers.length === 0) {
    throw new Error("No authenticated players are available to record.");
  }

  const maxScore = Math.max(...eligiblePlayers.map((player) => player.score));
  const winners = eligiblePlayers.filter((player) => player.score === maxScore);
  const winner = maxScore > 0 && winners.length === 1 ? winners[0] : undefined;

  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/rpc/record_game_match`,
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
    throw new Error(
      `Supabase returned ${response.status}: ${await response.text()}`
    );
  }
}