"use client";

import type { CSSProperties } from "react";

const REACTION_EMOJIS = ["😂", "🔥", "👏", "😱", "💀", "🎉"];
const BURST_PARTICLES = [
  [-42, -34],
  [-18, -43],
  [18, -43],
  [42, -32],
  [46, 16],
  [20, 42],
  [-20, 42],
  [-46, 16],
] as const;

export interface ReactionEvent {
  id: string;
  playerId: string;
  playerName: string;
  emoji: string;
}

interface Props {
  events: ReactionEvent[];
  onReact: (emoji: string, id: string) => void;
  onEventComplete: (id: string) => void;
}

export function ReactionBar({ events, onReact, onEventComplete }: Props) {
  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
        {events.map((event) => {
          return (
            <div
              key={event.id}
              className="absolute inset-0 grid place-items-center"
              aria-hidden="true"
            >
              <div
                className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.5),transparent_65%)]"
                style={{ animation: "reaction-flash 1.3s ease-out forwards" }}
              />
              {BURST_PARTICLES.map(([x, y], index) => (
                <span
                  key={`${event.id}-${index}`}
                  className="absolute left-1/2 top-1/2 select-none text-[clamp(3rem,12vw,8rem)] drop-shadow-lg"
                  style={
                    {
                      "--burst-x": `${x}vw`,
                      "--burst-y": `${y}vh`,
                      animation: "reaction-particle 1.25s cubic-bezier(0.16, 1, 0.3, 1) forwards",
                      animationDelay: `${index * 24}ms`,
                    } as CSSProperties
                  }
                >
                  {event.emoji}
                </span>
              ))}
              <span
                className="select-none text-[clamp(8rem,36vw,22rem)] drop-shadow-[0_12px_24px_rgba(33,22,74,0.35)]"
                style={{ animation: "reaction-pop 1.3s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
                onAnimationEnd={() => onEventComplete(event.id)}
              >
                {event.emoji}
              </span>
              <span className="sr-only">
                {event.playerName} reacted with {event.emoji}
              </span>
            </div>
          );
        })}
      </div>
      <nav
        aria-label="Send a room reaction"
        className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md justify-around gap-1 border-t-4 border-indigo-900 bg-amber-100/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur"
      >
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onReact(emoji, crypto.randomUUID())}
            aria-label={`Send ${emoji} reaction`}
            className="btn-toy flex h-12 w-12 items-center justify-center bg-white text-2xl"
          >
            {emoji}
          </button>
        ))}
      </nav>
    </>
  );
}
