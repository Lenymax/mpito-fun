import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 py-8 text-center">
      <section className="toy-card space-y-4 bg-violet-100 p-6">
        <p className="text-6xl" aria-hidden="true">🧩</p>
        <h1 className="text-3xl font-black text-indigo-950">Oops, wrong room!</h1>
        <p className="text-sm font-bold text-indigo-800">
          That page wandered off. Let&apos;s find another game.
        </p>
        <Link
          href="/"
          className="btn-toy flex min-h-11 items-center justify-center bg-amber-300 px-4 py-3"
        >
          Back to Mpito Fun
        </Link>
      </section>
    </main>
  );
}
