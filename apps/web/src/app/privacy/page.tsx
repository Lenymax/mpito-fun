import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 py-8">
      <Link href="/home" className="btn-toy inline-flex items-center gap-1.5 bg-white px-4 py-3">
        ← Back
      </Link>
      <article className="toy-card mt-6 space-y-4 bg-white p-6">
        <h1 className="text-3xl font-black">Privacy</h1>
        <p className="text-sm font-bold text-indigo-800">
          Last updated: December 21, 2026
        </p>
        <section className="space-y-2">
          <h2 className="text-lg font-black">Information used by the app</h2>
          <p className="text-sm leading-relaxed text-indigo-900">
            Mpito Fun can be played without an account. Online rooms process a
            room code, display name, avatar, game actions, and scores to run the
            game. If you sign in, Supabase Auth processes your email and account
            identifier. Eligible online match results may be stored for
            leaderboards.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-black">Storage and providers</h2>
          <p className="text-sm leading-relaxed text-indigo-900">
            The app uses browser storage for preferences and guest experience
            data. Online rooms and account data use Cloudflare and Supabase
            services configured by the operator. Do not enter sensitive personal
            information in names, answers, or custom game cards.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-black">Your choices</h2>
          <p className="text-sm leading-relaxed text-indigo-900">
            You may play without signing in. For account, access, or deletion
            requests, contact the app operator through the project repository.
            This page describes the current MVP and should be updated with the
            operator&apos;s contact details and retention practices before a
            public commercial launch.
          </p>
        </section>
      </article>
    </main>
  );
}
