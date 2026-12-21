"use client";

import { useState } from "react";
import Link from "next/link";

interface TermsGateModalProps {
  onAccepted: () => void;
}

export function TermsGateModal({ onAccepted }: TermsGateModalProps) {
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptTerms = () => {
    if (!checked) return;
    try {
      localStorage.setItem("mpito_terms_accepted_v1", "true");
      onAccepted();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? `Could not save your agreement: ${saveError.message}`
          : "Could not save your agreement. Please check your browser storage.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-indigo-950/70 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-gate-title"
        className="toy-card w-full max-w-md space-y-4 bg-white p-5"
      >
        <div className="text-center">
          <p className="text-4xl" aria-hidden="true">🤝</p>
          <h2 id="terms-gate-title" className="mt-2 text-2xl font-black">
            A quick agreement before we play
          </h2>
        </div>
        <div className="space-y-2 rounded-2xl border-2 border-indigo-900 bg-white p-4 text-sm leading-relaxed text-indigo-950">
          <p>
            Be kind and respectful. Don&apos;t share private or sensitive
            information in names, chat, or game prompts. Anyone can pass on a
            prompt or leave a room.
          </p>
          <p>
            Games and scores are casual and provided as-is. Spicy 18+ play is
            for consenting adults only. We use account and gameplay details to
            run online features; read the full{" "}
            <Link href="/terms" className="font-black underline">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-black underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <label className="flex items-start gap-3 rounded-2xl border-2 border-indigo-900 bg-amber-100 p-3 text-sm font-bold text-indigo-950">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => {
              setChecked(event.target.checked);
              setError(null);
            }}
            className="mt-0.5 h-5 w-5 shrink-0 accent-indigo-800"
          />
          <span>
            I agree to the Terms &amp; Conditions and Privacy Policy
          </span>
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-900">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={acceptTerms}
          disabled={!checked}
          className="btn-toy w-full bg-emerald-300 px-4 py-3.5 text-base disabled:opacity-50"
        >
          Accept &amp; Enter Game
        </button>
      </section>
    </div>
  );
}
