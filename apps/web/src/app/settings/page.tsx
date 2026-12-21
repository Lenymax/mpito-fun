"use client";

import Link from "next/link";
import { Settings2, Volume2, Vibrate, Type } from "lucide-react";
import { useSettings, type AppSettings } from "@/lib/settings";

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (enabled: boolean) => void;
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h3 className="font-black text-indigo-950">{title}</h3>
        <p className="text-xs font-semibold text-indigo-700">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`btn-toy min-w-[4.5rem] px-3 py-2 text-sm ${
          checked ? "bg-emerald-300" : "bg-slate-200"
        }`}
      >
        {checked ? "On" : "Off"}
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSetting } = useSettings();
  const update = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => updateSetting(key, value);

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pt-8 pb-32">
      <header className="mb-5 flex items-center justify-between">
        <Link href="/" className="btn-toy inline-flex items-center bg-white px-3 py-2 text-sm">
          🏠 Home
        </Link>
        <h1 className="flex items-center gap-2 text-xl font-black text-indigo-950">
          <Settings2 className="h-6 w-6" aria-hidden="true" />
          Settings
        </h1>
      </header>

      <section className="toy-card mb-4 space-y-5 bg-white p-5">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-indigo-900">
          <Volume2 className="h-5 w-5" aria-hidden="true" />
          Sound &amp; feel
        </h2>
        <ToggleRow
          title="Sound effects"
          description="Tiny pops and win chimes"
          checked={settings.soundEnabled}
          onChange={(value) => update("soundEnabled", value)}
        />
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="sound-volume" className="text-sm font-black text-indigo-950">
              Volume
            </label>
            <span className="rounded-full border-2 border-indigo-900 bg-amber-100 px-2 py-0.5 text-xs font-black text-indigo-950">
              {settings.volume}%
            </span>
          </div>
          <input
            id="sound-volume"
            type="range"
            min="0"
            max="100"
            step="5"
            value={settings.volume}
            onChange={(event) => update("volume", Number(event.target.value))}
            className="h-11 w-full accent-indigo-700"
          />
        </div>
        <ToggleRow
          title="Vibration / haptics"
          description="A small buzz for game actions"
          checked={settings.hapticsEnabled}
          onChange={(value) => update("hapticsEnabled", value)}
        />
        <div className="flex items-center gap-2 rounded-2xl border-2 border-indigo-900 bg-sky-100 p-3 text-xs font-bold text-indigo-900">
          <Vibrate className="h-4 w-4 shrink-0" aria-hidden="true" />
          Haptics work on supported phones and browsers.
        </div>
      </section>

      <section className="toy-card mb-4 space-y-4 bg-violet-100 p-5">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-indigo-950">
          <span aria-hidden="true">🃏</span>
          Card animation
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {([
            { id: "flip", label: "Flip" },
            { id: "slide", label: "Slide" },
            { id: "instant", label: "Instant" },
          ] as const).map((animation) => (
            <button
              key={animation.id}
              type="button"
              aria-pressed={settings.cardAnimation === animation.id}
              onClick={() => update("cardAnimation", animation.id)}
              className={`btn-toy px-2 py-3 text-sm ${
                settings.cardAnimation === animation.id
                  ? "bg-amber-300"
                  : "bg-white"
              }`}
            >
              {animation.label}
            </button>
          ))}
        </div>
      </section>

      <section className="toy-card space-y-5 bg-amber-100 p-5">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-indigo-950">
          <Type className="h-5 w-5" aria-hidden="true" />
          Accessibility
        </h2>
        <ToggleRow
          title="High contrast mode"
          description="Stronger borders and clearer colors"
          checked={settings.highContrast}
          onChange={(value) => update("highContrast", value)}
        />
        <ToggleRow
          title="Large text"
          description="Make app text easier to read"
          checked={settings.largeText}
          onChange={(value) => update("largeText", value)}
        />
      </section>
    </main>
  );
}
