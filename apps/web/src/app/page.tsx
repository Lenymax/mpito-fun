"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { Gamepad2, Heart, Loader2, Mail, Sparkles, Users, Wifi } from "lucide-react";
import Link from "next/link";
import { TermsGateModal } from "@/components/TermsGateModal";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

type AuthMode = "signin" | "signup";

export default function LandingPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [termsRequired, setTermsRequired] = useState(false);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setCheckingSession(false);
      return;
    }

    let active = true;
    const handleSession = (nextSession: Session | null) => {
      if (!active) return;
      const signedInSession =
        nextSession && !nextSession.user.is_anonymous ? nextSession : null;
      setSession(signedInSession);
      if (signedInSession) {
        try {
          if (localStorage.getItem("mpito_terms_accepted_v1") === "true") {
            router.replace("/home");
          } else {
            setTermsRequired(true);
          }
        } catch {
          setTermsRequired(true);
          setError("Browser storage is unavailable; we cannot verify your agreement.");
        }
      } else {
        setTermsRequired(false);
      }
      setCheckingSession(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      handleSession(nextSession);
    });
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(sessionError.message);
        setCheckingSession(false);
        return;
      }
      handleSession(data.session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const sendMagicLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase || busy) return;

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const options = {
        emailRedirectTo: window.location.origin,
        shouldCreateUser: mode === "signup",
        ...(mode === "signup" && displayName.trim()
          ? { data: { display_name: displayName.trim().slice(0, 20) } }
          : {}),
      };
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options,
      });
      if (signInError) throw signInError;
      setMessage(
        `Check ${email.trim()} for your secure sign-in link. It may take a minute to arrive.`,
      );
    } catch (authError) {
      setError(
        authError instanceof Error
          ? authError.message
          : "Could not send your sign-in link. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const continueAsGuest = () => {
    try {
      localStorage.setItem("mpito_guest_mode_v1", "true");
      router.push("/home");
    } catch (storageError) {
      setError(
        storageError instanceof Error
          ? `Guest mode could not be saved: ${storageError.message}`
          : "Guest mode could not be saved. Please check your browser storage.",
      );
    }
  };

  if (checkingSession) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-5">
        <p className="flex items-center gap-2 font-black text-indigo-950">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          Getting the game ready…
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8">
      <header className="mb-5 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-indigo-900 bg-violet-300 text-indigo-950 shadow-[0_5px_0_#21164a]">
          <Gamepad2 className="h-9 w-9" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-indigo-950">
          Mpito Fun
        </h1>
        <p className="mt-1 text-lg font-black text-indigo-800">
          Big laughs. Tiny rules.
        </p>
        <p className="mt-2 text-sm font-bold text-indigo-800">
          Bring your people together, wherever they are.
        </p>
      </header>

      <div className="mb-5 flex flex-wrap justify-center gap-2">
        {[
          { label: "Groups", icon: <Users className="h-3.5 w-3.5" /> },
          { label: "Couples", icon: <Heart className="h-3.5 w-3.5" /> },
          { label: "Remote", icon: <Wifi className="h-3.5 w-3.5" /> },
          { label: "Pass & Play", icon: <Sparkles className="h-3.5 w-3.5" /> },
        ].map((feature) => (
          <span
            key={feature.label}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-indigo-900 bg-white px-3 py-1.5 text-xs font-black text-indigo-950 shadow-[0_3px_0_#21164a]"
          >
            {feature.icon}
            {feature.label}
          </span>
        ))}
      </div>

      <section className="toy-card space-y-4 bg-white p-5">
        <div className="text-center">
          <h2 className="text-xl font-black text-indigo-950">
            {mode === "signin" ? "Welcome back!" : "Create your account"}
          </h2>
          <p className="mt-1 text-sm font-bold text-slate-700">
            Get a secure one-time link in your inbox. No password needed.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <p className="rounded-2xl border-2 border-indigo-900 bg-amber-100 p-3 text-sm font-bold text-indigo-950">
            Email sign-in is not configured right now. You can jump in as a
            guest and still play.
          </p>
        ) : (
          <form onSubmit={sendMagicLink} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(["signin", "signup"] as const).map((nextMode) => (
                <button
                  key={nextMode}
                  type="button"
                  aria-pressed={mode === nextMode}
                  onClick={() => {
                    setMode(nextMode);
                    setMessage(null);
                    setError(null);
                  }}
                  className={`btn-toy px-2 py-2 text-sm ${
                    mode === nextMode ? "bg-violet-200" : "bg-white"
                  }`}
                >
                  {nextMode === "signin" ? "Sign In" : "Sign Up"}
                </button>
              ))}
            </div>
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="display-name"
                  className="mb-1 block text-xs font-black text-indigo-950"
                >
                  Display name (optional)
                </label>
                <input
                  id="display-name"
                  type="text"
                  autoComplete="nickname"
                  maxLength={20}
                  placeholder="Your nickname"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  className="toy-input w-full"
                />
              </div>
            )}
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-black text-indigo-950"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="toy-input w-full"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="btn-toy flex w-full items-center justify-center gap-2 bg-emerald-300 px-4 py-3.5"
            >
              {busy ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Mail className="h-5 w-5" aria-hidden="true" />
              )}
              {busy ? "Sending link…" : "Email me a sign-in link"}
            </button>
          </form>
        )}

        {message && (
          <p role="status" className="rounded-xl bg-emerald-100 p-3 text-sm font-bold text-emerald-950">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-950">
            {error}
          </p>
        )}
      </section>

      <button
        type="button"
        onClick={continueAsGuest}
        className="btn-toy mt-4 flex w-full items-center justify-center gap-2 bg-amber-300 px-4 py-4 text-base"
      >
        <Sparkles className="h-5 w-5" aria-hidden="true" />
        Continue as Guest
      </button>

      <footer className="mt-5 flex items-center justify-center gap-5 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs font-bold text-indigo-900">
        <Link href="/terms" className="underline underline-offset-2">
          Terms &amp; Conditions
        </Link>
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>
      </footer>

      {session && termsRequired && (
        <TermsGateModal
          onAccepted={() => {
            setTermsRequired(false);
            router.replace("/home");
          }}
        />
      )}
    </main>
  );
}
