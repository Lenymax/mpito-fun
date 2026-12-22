import { describe, expect, it } from "vitest";
import {
  hashReconnectToken,
  generateRoomCode,
  isValidCustomCard,
  isValidMessageSize,
  isValidRoomCode,
  resolvePublicPlayerId,
  CHARADES_CARDS,
  SERVER_TOD_DECKS,
} from "./index";

describe("phase 1 security invariants", () => {
  it("issues a token and stores only its hash", async () => {
    const hash = await hashReconnectToken("secret-reconnect-token");
    expect(hash).not.toContain("secret-reconnect-token");
    expect(hash).toHaveLength(64);
  });

  it("keeps verified account IDs private behind a public player ID", () => {
    expect(
      resolvePublicPlayerId(
        [{ id: "public-player-id", userId: "verified-supabase-user-id" }],
        "verified-supabase-user-id",
        "new-public-player-id",
      ),
    ).toBe("public-player-id");
    expect(generateRoomCode()).toMatch(/^[A-Z0-9]{6}$/);
  });

  it("keeps the existing full card decks available to the server", () => {
    expect(SERVER_TOD_DECKS.family.truths).toHaveLength(125);
    expect(SERVER_TOD_DECKS.friends.dares).toHaveLength(130);
    expect(CHARADES_CARDS.length).toBeGreaterThan(50);
  });

  it("rejects invalid room codes and oversized messages", () => {
    expect(isValidRoomCode("MP42")).toBe(false);
    expect(isValidRoomCode("ABC234")).toBe(true);
    expect(isValidMessageSize("x".repeat(4096))).toBe(true);
    expect(isValidMessageSize("x".repeat(4097))).toBe(false);
  });

  it("enforces custom-card text limits", () => {
    expect(isValidCustomCard("  ")).toBe(false);
    expect(isValidCustomCard("x".repeat(160))).toBe(true);
    expect(isValidCustomCard("x".repeat(161))).toBe(false);
  });
});
