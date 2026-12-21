"use client";

import { useEffect, useState } from "react";
import { Palette, UserRound, X } from "lucide-react";

export const AVATAR_OPTIONS = [
  "🦁", "🐼", "🦊", "🐸", "🦄", "🐙",
  "🚀", "👑", "😎", "🤖", "🐱", "🦋",
];

export const ACCENT_OPTIONS = [
  { id: "candy", label: "Candy", color: "bg-pink-400" },
  { id: "sunny", label: "Sunny", color: "bg-amber-300" },
  { id: "ocean", label: "Ocean", color: "bg-sky-400" },
] as const;

export type AccentId = (typeof ACCENT_OPTIONS)[number]["id"];

export function getSavedAvatar() {
  if (typeof window === "undefined") return AVATAR_OPTIONS[0];
  const saved = localStorage.getItem("mpito_avatar");
  return AVATAR_OPTIONS.includes(saved || "") ? saved! : AVATAR_OPTIONS[0];
}

export function getSavedAccent(): AccentId {
  if (typeof window === "undefined") return "sunny";
  const saved = localStorage.getItem("mpito_accent");
  return ACCENT_OPTIONS.some((accent) => accent.id === saved)
    ? (saved as AccentId)
    : "sunny";
}

export function AccentTheme() {
  useEffect(() => {
    document.documentElement.dataset.accent = getSavedAccent();
  }, []);

  return null;
}

interface Props {
  avatar: string;
  accent: AccentId;
  onAvatarChange: (avatar: string) => void;
  onAccentChange: (accent: AccentId) => void;
}

export function AvatarPicker({
  avatar,
  accent,
  onAvatarChange,
  onAccentChange,
}: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  const selectAvatar = (next: string) => {
    localStorage.setItem("mpito_avatar", next);
    onAvatarChange(next);
  };

  const selectAccent = (next: AccentId) => {
    localStorage.setItem("mpito_accent", next);
    onAccentChange(next);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-toy inline-flex items-center gap-2 bg-white px-4 py-2.5 text-sm"
        aria-label="Open profile and theme settings"
      >
        <span className="text-xl">{avatar}</span>
        <UserRound className="h-4 w-4" />
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-indigo-950/50 p-3 sm:items-center"
          onClick={() => setOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Your profile"
            className="toy-card w-full max-w-sm p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-black">Your toy box</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-toy flex h-10 w-10 items-center justify-center bg-rose-200"
                aria-label="Close profile"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="mb-5">
              <p className="mb-3 text-xs font-black uppercase tracking-wide">
                Pick your buddy
              </p>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => selectAvatar(option)}
                    aria-label={`Choose ${option} avatar`}
                    aria-pressed={avatar === option}
                    className={`btn-toy flex aspect-square items-center justify-center bg-amber-100 text-2xl ${
                      avatar === option ? "ring-4 ring-pink-400" : ""
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-wide">
                <Palette className="h-4 w-4" /> Pick a vibe
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ACCENT_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => selectAccent(option.id)}
                    aria-pressed={accent === option.id}
                    className={`btn-toy ${option.color} px-2 py-3 text-sm ${
                      accent === option.id ? "ring-4 ring-indigo-300" : ""
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
