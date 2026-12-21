"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import Link from "next/link";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Room screen crashed", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 py-8 text-center">
          <section className="toy-card space-y-4 bg-rose-100 p-6">
            <p className="text-5xl" aria-hidden="true">🧸</p>
            <h1 className="text-2xl font-black text-indigo-950">
              Let&apos;s get you back in the game
            </h1>
            <p className="text-sm font-bold text-indigo-800">
              This room hit a little bump. Reload it or head back home.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-toy w-full bg-amber-300 px-4 py-3"
            >
              Reload room
            </button>
            <Link
              href="/"
              className="btn-toy flex w-full items-center justify-center bg-white px-4 py-3"
            >
              Back home
            </Link>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
