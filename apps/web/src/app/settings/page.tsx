"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, LogOut, Settings2, Volume2, Vibrate, Type } from "lucide-react";
import { useSettings, type AppSettings } from "@/lib/settings";
import { getSupabase } from "@/lib/supabase";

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
        <p className="text-xs font-semibold text-slate-700">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={`${title}: ${checked ? "on" : "off"}`}
        onClick={() => onChange(!checked)}
        className={`relative h-10 w-[4.75rem] min-h-10 min-w-0 rounded-full border-4 border-indigo-900 shadow-[0_4px_0_#21164a] transition-colors ${
          checked ? "bg-emerald-300" : "bg-slate-300"
        }`}
      >
        <span className="sr-only">{checked ? "On" : "Off"}</span>
        <span
          aria-hidden="true"
          className={`absolute top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-indigo-900 bg-white text-[9px] font-black transition-transform ${
            checked ? "translate-x-[2.1rem]" : "translate-x-0.5"
          }`}
        >
          {checked ? "ON" : "OFF"}
        </span>
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { settings, updateSetting } = useSettings();
  const [session, setSession] = useState<Session | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setAccountLoading(false);
      return;
    }

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAccountLoading(false);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAccountError(error.message);
      setSession(data.session);
      setAccountLoading(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const switchAccount = async () => {
    if (accountBusy) return;
    setAccountError(null);
    if (!session) {
      router.push("/");
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setAccountError("Account sign-out is not configured.");
      return;
    }
    setAccountBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.replace("/");
    } catch (signOutError) {
      setAccountError(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not sign out. Please try again.",
      );
    } finally {
      setAccountBusy(false);
    }
  };

  const update = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => updateSetting(key, value);

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pt-8 pb-28">
      <header className="mb-5 flex items-center justify-between">
        <Link href="/home" className="btn-toy inline-flex items-center gap-1.5 bg-white px-3 py-2 text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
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
            disabled={!settings.soundEnabled}
            className={`h-11 w-full accent-indigo-700 disabled:cursor-not-allowed disabled:accent-slate-400 ${
              settings.soundEnabled ? "" : "opacity-40 grayscale"
            }`}
          />
        </div>
        <ToggleRow
          title="Vibration / haptics"
          description="A small buzz for game actions"
          checked={settings.hapticsEnabled}
          onChange={(value) => update("hapticsEnabled", value)}
        />
        <div className="flex items-center gap-2 rounded-2xl border-2 border-indigo-900 bg-sky-100 p-3 text-xs font-bold text-slate-800">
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

      <section className="toy-card mt-4 space-y-4 bg-white p-5">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wide text-indigo-950">
            Legal &amp; Safety
          </h2>
          <p className="mt-1 text-xs font-semibold text-slate-700">
            Read how Mpito Fun works and how your information is handled.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/terms"
            className="btn-toy flex items-center justify-center bg-amber-100 px-2 py-3 text-center text-sm"
          >
            Terms &amp; Conditions
          </Link>
          <Link
            href="/privacy"
            className="btn-toy flex items-center justify-center bg-sky-100 px-2 py-3 text-center text-sm"
          >
            Privacy Policy
          </Link>
        </div>
        <p className="text-xs font-semibold text-slate-700">
          {accountLoading
            ? "Checking account…"
            : session?.user.email
              ? `Signed in as ${session.user.email}`
              : "Playing without an account"}
        </p>
        {accountError && (
          <p role="alert" className="rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-900">
            {accountError}
          </p>
        )}
        <button
          type="button"
          onClick={() => void switchAccount()}
          disabled={accountBusy || accountLoading}
          className="btn-toy flex w-full items-center justify-center gap-2 bg-rose-200 px-4 py-3 text-sm"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {accountBusy
            ? "Signing out…"
            : accountLoading
              ? "Checking account…"
              : "Sign Out / Switch Account"}
        </button>
      </section>
    </main>
  );
}
