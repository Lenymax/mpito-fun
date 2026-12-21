"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/home", emoji: "🏠", label: "Home" },
  { href: "/leaderboard", emoji: "🏆", label: "Ranks" },
  { href: "/store", emoji: "🛍️", label: "Store" },
  { href: "/settings", emoji: "⚙️", label: "Settings" },
];

export function BottomNav() {
  const pathname = usePathname();
  if (["/", "/room", "/play", "/play/setup"].includes(pathname)) return null;
  if (!TABS.some((tab) => tab.href === pathname)) return null;

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-3 z-[60] mx-auto w-[calc(100%-1.5rem)] max-w-md rounded-3xl border-4 border-indigo-900 bg-white/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_5px_0_#21164a] backdrop-blur"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center rounded-2xl px-1 py-1 text-[11px] font-black ${
                active
                  ? "border-4 border-indigo-900 bg-amber-200 text-indigo-950 shadow-[0_3px_0_#21164a]"
                  : "text-indigo-700 hover:bg-indigo-50"
              }`}
            >
              <span className="text-xl leading-none" aria-hidden="true">
                {tab.emoji}
              </span>
              <span className="mt-1">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
