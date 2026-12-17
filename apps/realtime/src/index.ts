import { DurableObject } from "cloudflare:workers";

export interface Env {
  GAME_ROOM: DurableObjectNamespace<GameRoom>;
}

interface Player {
  id: string;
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
    | "hint-rush"
    | "couples-sync"
    | "color-clash"
    | "ludo"
    | "dice";
  players: Record<string, Player>;
  turnOrder: string[];
  currentTurnIndex: number;
  roundData: Record<string, unknown>;
}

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
    const playerName = url.searchParams.get("name")?.slice(0, 20) || "Guest";
    const playerId = url.searchParams.get("playerId") || crypto.randomUUID();

    await this.ensureState(roomCode);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const isFirstPlayer = Object.keys(this.state!.players).length === 0;
    server.serializeAttachment({ playerId, playerName });
    this.ctx.acceptWebSocket(server);

    this.state!.players[playerId] = {
      id: playerId,
      name: playerName,
      score: 0,
      isHost: isFirstPlayer,
    };
    if (!this.state!.turnOrder.includes(playerId)) {
      this.state!.turnOrder.push(playerId);
    }

    await this.saveAndBroadcast();

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, rawMessage: string | ArrayBuffer) {
    if (typeof rawMessage !== "string") return;
    await this.ensureState("ROOM");

    const meta = ws.deserializeAttachment() as { playerId: string } | null;
    if (!meta) return;

    let msg: { type: string; payload?: Record<string, unknown> };
    try {
      msg = JSON.parse(rawMessage);
    } catch {
      return;
    }

    const player = this.state!.players[meta.playerId];
    if (!player) return;

    switch (msg.type) {
      case "SELECT_GAME": {
        if (!player.isHost) return;
        const game = msg.payload?.gameType as RoomState["gameType"];
        if (game) {
          this.state!.gameType = game;
          this.state!.roundData = {};
          this.state!.currentTurnIndex = 0;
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
        if (this.state!.players[targetId] && Number.isFinite(points)) {
          this.state!.players[targetId].score += points;
        }
        break;
      }

      case "RESET_TO_LOBBY": {
        if (!player.isHost) return;
        this.state!.gameType = "lobby";
        this.state!.roundData = {};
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
    const meta = ws.deserializeAttachment() as { playerId: string } | null;
    if (!meta) return;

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
    };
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
