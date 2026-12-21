"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Loader2, LogIn, LogOut, Mail, X } from "lucide-react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export function AccountAccess() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const sendMagicLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase || busy) return;

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const cleanEmail = email.trim();
      const userData = {
        display_name:
          displayName.trim() || cleanEmail.split("@")[0].slice(0, 20),
      };
      if (session?.user.is_anonymous) {
        const { error: updateError } = await supabase.auth.updateUser(
          { email: cleanEmail, data: userData },
          { emailRedirectTo: window.location.origin }
        );
        if (updateError) throw updateError;
        setMessage(
          "Check your email to confirm the address and keep this guest account."
        );
      } else {
        const { error: signInError } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            emailRedirectTo: window.location.origin,
            data: userData,
          },
        });
        if (signInError) throw signInError;
        setMessage("Check your email for a sign-in link. It can also create your account.");
      }
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Could not send the sign-in link. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    const supabase = getSupabase();
    if (!supabase || busy) return;

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setMessage("You have been signed out. You can still play as a guest.");
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not sign out. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError(null);
          setMessage(null);
        }}
        className="btn-toy inline-flex w-full items-center justify-center gap-1.5 bg-violet-200 px-2 py-3 text-xs"
        aria-label={
          session?.user.is_anonymous
            ? "Link an email to your guest account"
            : session
              ? "Open account settings"
              : "Sign in or create an account"
        }
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LogIn className="h-4 w-4" />
        )}
        {session?.user.is_anonymous ? "Guest" : session ? "Account" : "Sign in"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-indigo-950/60 p-4"
          onClick={() => !busy && setOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-access-title"
            className="toy-card relative w-full max-w-sm space-y-4 p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={busy}
              className="btn-toy absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-rose-200"
              aria-label="Close account settings"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 id="account-access-title" className="pr-10 text-xl font-black">
              Your account
            </h2>

            {!isSupabaseConfigured ? (
              <p className="rounded-xl bg-amber-100 p-3 text-sm font-bold text-indigo-900">
                Account sign-in is not configured. You can still play as a guest.
              </p>
            ) : session && !session.user.is_anonymous ? (
              <>
                <p className="text-sm font-bold text-indigo-800">
                  Signed in as <span className="break-all">{session.user.email}</span>
                </p>
                <p className="text-xs font-semibold text-indigo-600">
                  Sign in before joining an online room to associate eligible
                  match results with your leaderboard profile.
                </p>
                <button
                  type="button"
                  onClick={signOut}
                  disabled={busy}
                  className="btn-toy flex w-full items-center justify-center gap-2 bg-rose-200 px-4 py-3"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                  Sign out
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-indigo-700">
                  {session?.user.is_anonymous
                    ? "Save this guest account with your email. Confirming it keeps your current account identity."
                    : "Sign in or create an account with your email. We’ll send you a one-time link—no password needed."}
                </p>
                <form onSubmit={sendMagicLink} className="space-y-3">
                  <div>
                    <label
                      htmlFor="account-display-name"
                      className="mb-1 block text-xs font-black text-indigo-800"
                    >
                      Display name (optional)
                    </label>
                    <input
                      id="account-display-name"
                      type="text"
                      autoComplete="nickname"
                      maxLength={20}
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      className="toy-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="account-email"
                      className="mb-1 block text-xs font-black text-indigo-800"
                    >
                      Email address
                    </label>
                    <input
                      id="account-email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="toy-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-toy flex w-full items-center justify-center gap-2 bg-emerald-300 px-4 py-3"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    {session?.user.is_anonymous
                      ? "Link email to guest account"
                      : "Send sign-in link"}
                  </button>
                </form>
                <p className="text-xs font-semibold text-indigo-500">
                  {session?.user.is_anonymous
                    ? "You can keep playing as a guest if you skip this."
                    : "Guest play remains available. Guest scores are not linked to an account leaderboard."}
                </p>
              </>
            )}

            {message && (
              <p role="status" className="rounded-xl bg-emerald-100 p-3 text-sm font-bold text-emerald-900">
                {message}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-900">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
