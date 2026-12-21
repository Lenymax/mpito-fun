"use client";

const REACTION_EMOJIS = ["😂", "🔥", "👏", "😱", "💀", "🎉"];

export interface ReactionEvent {
  id: string;
  playerId: string;
  playerName: string;
  emoji: string;
}

interface Props {
  events: ReactionEvent[];
  onReact: (emoji: string) => void;
}

export function ReactionBar({ events, onReact }: Props) {
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-30 h-[70vh] overflow-hidden">
        {events.map((event) => {
          const position = [...event.id].reduce(
            (total, character) => total + character.charCodeAt(0),
            0
          );
          return (
            <div
              key={event.id}
              className="absolute bottom-0 flex animate-[float-up_2.6s_ease-out_forwards] flex-col items-center"
              style={{ left: `${12 + (position % 76)}%` }}
            >
              <span className="text-5xl drop-shadow-md">{event.emoji}</span>
              <span className="rounded-full border-2 border-indigo-900 bg-white px-2 py-0.5 text-[10px] font-black text-indigo-950">
                {event.playerName}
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
            onClick={() => onReact(emoji)}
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
