"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type CardAnimation = "flip" | "slide" | "instant";

export interface AppSettings {
  soundEnabled: boolean;
  volume: number;
  hapticsEnabled: boolean;
  cardAnimation: CardAnimation;
  highContrast: boolean;
  largeText: boolean;
}

interface SettingsContextValue {
  settings: AppSettings;
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => void;
  vibrate: () => void;
}

const STORAGE_KEY = "mpito_settings";
const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: false,
  volume: 70,
  hapticsEnabled: false,
  cardAnimation: "flip",
  highContrast: false,
  largeText: false,
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

function parseSettings(raw: string | null): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;
  const parsed = JSON.parse(raw) as Partial<AppSettings>;
  return {
    soundEnabled:
      typeof parsed.soundEnabled === "boolean"
        ? parsed.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    volume:
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.min(100, Math.max(0, parsed.volume))
        : DEFAULT_SETTINGS.volume,
    hapticsEnabled:
      typeof parsed.hapticsEnabled === "boolean"
        ? parsed.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    cardAnimation:
      parsed.cardAnimation === "flip" ||
      parsed.cardAnimation === "slide" ||
      parsed.cardAnimation === "instant"
        ? parsed.cardAnimation
        : DEFAULT_SETTINGS.cardAnimation,
    highContrast:
      typeof parsed.highContrast === "boolean"
        ? parsed.highContrast
        : DEFAULT_SETTINGS.highContrast,
    largeText:
      typeof parsed.largeText === "boolean"
        ? parsed.largeText
        : DEFAULT_SETTINGS.largeText,
  };
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setSettings(parseSettings(localStorage.getItem(STORAGE_KEY)));
    } catch (error) {
      console.warn("Could not load Mpito Fun settings.", error);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    document.documentElement.classList.toggle(
      "high-contrast",
      settings.highContrast,
    );
    document.documentElement.classList.toggle("large-text", settings.largeText);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      console.warn("Could not save Mpito Fun settings.", error);
    }
  }, [loaded, settings]);

  const updateSetting = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      setSettings((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const vibrate = useCallback(() => {
    if (!settings.hapticsEnabled || typeof navigator === "undefined") return;
    navigator.vibrate?.(25);
  }, [settings.hapticsEnabled]);

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, vibrate }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider.");
  }
  return context;
}
