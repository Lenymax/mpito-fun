"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useSettings } from "@/lib/settings";

type Sound = "pop" | "ding" | "win";

interface SoundContextValue {
  enabled: boolean;
  play: (sound: Sound) => void;
  toggle: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundEffectsProvider({ children }: { children: ReactNode }) {
  const { settings, updateSetting } = useSettings();
  const audioContext = useRef<AudioContext | null>(null);

  const play = useCallback(
    (sound: Sound) => {
      if (!settings.soundEnabled || settings.volume <= 0) return;
      const context = audioContext.current;
      if (!context || context.state !== "running") return;

      const notes =
        sound === "win"
          ? [523.25, 659.25, 783.99]
          : sound === "ding"
            ? [880]
            : [440];
      const now = context.currentTime;
      notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + index * 0.09;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(
          0.12 * (settings.volume / 100),
          start + 0.015,
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.23);
      });
    },
    [settings.soundEnabled, settings.volume],
  );

  const toggle = useCallback(() => {
    const nextEnabled = !settings.soundEnabled;
    if (nextEnabled) {
      const AudioContextConstructor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioContextConstructor) {
        audioContext.current ??= new AudioContextConstructor();
        void audioContext.current.resume();
      }
    }
    updateSetting("soundEnabled", nextEnabled);
  }, [settings.soundEnabled, updateSetting]);

  return (
    <SoundContext.Provider
      value={{ enabled: settings.soundEnabled, play, toggle }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSoundEffects() {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error("useSoundEffects must be used within SoundEffectsProvider.");
  }
  return context;
}

export function SoundEffectsToggle() {
  const { enabled, toggle } = useSoundEffects();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={enabled ? "Turn sound effects off" : "Turn sound effects on"}
      aria-pressed={enabled}
      className="btn-toy flex h-11 w-11 items-center justify-center bg-white"
    >
      {enabled ? (
        <Volume2 className="h-5 w-5" aria-hidden="true" />
      ) : (
        <VolumeX className="h-5 w-5" aria-hidden="true" />
      )}
    </button>
  );
}
