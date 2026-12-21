import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 py-8">
      <Link href="/home" className="btn-toy inline-flex items-center gap-1.5 bg-white px-4 py-3">
        ← Back
      </Link>
      <article className="toy-card mt-6 space-y-4 bg-white p-6">
        <h1 className="text-3xl font-black">Terms &amp; Conditions</h1>
        <p className="text-sm font-bold text-indigo-800">
          Last updated: December 21, 2026
        </p>
        <section className="space-y-2">
          <h2 className="text-lg font-black">Play kindly</h2>
          <p className="text-sm leading-relaxed text-indigo-900">
            Use Mpito Fun respectfully. Do not submit abusive, unlawful, or
            private personal information in room names, answers, reactions, or
            custom prompts. Anyone may pass on a prompt or leave a room.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-black">Accounts and scores</h2>
          <p className="text-sm leading-relaxed text-indigo-900">
            Guest play is provided as-is. Account and leaderboard features
            depend on third-party services. Scores are casual game records and
            are not guaranteed to be cheat-proof, prizes, or a measure of skill.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-black">Availability</h2>
          <p className="text-sm leading-relaxed text-indigo-900">
            This MVP is provided as-is and may change or be unavailable. The
            Spicy 18+ mode requires all players to be adults and consenting;
            self-confirmation is not age verification. This page is a starter
            summary, not legal advice. The operator should obtain appropriate
            legal review before commercial launch.
          </p>
        </section>
      </article>
    </main>
  );
}
