"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Share2,
  Layers,
  HelpCircle,
  Sparkles,
  Clock,
  BarChart3,
  Settings,
  Search,
  LogOut,
} from "lucide-react";
import { apiFetch } from "@/lib/utils/apiFetch";

const ITEMS = [
  { href: "/", label: "Mind", icon: Share2 },
  { href: "/holes", label: "Rabbit Holes", icon: Layers },
  { href: "/questions", label: "Questions", icon: HelpCircle },
  { href: "/discoveries", label: "Discoveries", icon: Sparkles },
  { href: "/timeline", label: "Timeline", icon: Clock },
  { href: "/stats", label: "Statistics", icon: BarChart3 },
];

export function NavRail({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 flex-row items-center gap-1 rounded-2xl border border-void-600/80 bg-void-900/70 p-2 shadow-soft backdrop-blur-md md:bottom-auto md:left-4 md:top-1/2 md:flex-col md:-translate-x-0 md:-translate-y-1/2"
    >
      <button
        onClick={onOpenPalette}
        title="Search (Cmd+K)"
        aria-label="Open command palette"
        className="group relative mb-1 flex h-10 w-10 items-center justify-center rounded-xl text-mist-400 transition hover:bg-void-700/70 hover:text-mist-100"
      >
        <Search size={17} />
      </button>
      <div className="mb-1 h-px w-6 bg-void-600" />
      {ITEMS.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            aria-label={item.label}
            className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
              active
                ? "bg-ember-500/10 text-ember-400"
                : "text-mist-400 hover:bg-void-700/70 hover:text-mist-100"
            }`}
          >
            <Icon size={17} />
            <span className="pointer-events-none absolute left-12 whitespace-nowrap rounded-md border border-void-600 bg-void-850 px-2 py-1 text-xs text-mist-200 opacity-0 shadow-soft transition group-hover:opacity-100">
              {item.label}
            </span>
          </Link>
        );
      })}
      <div className="my-1 h-px w-6 bg-void-600" />
      <Link
        href="/settings"
        title="Settings"
        aria-label="Settings"
        className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
          pathname.startsWith("/settings")
            ? "bg-ember-500/10 text-ember-400"
            : "text-mist-400 hover:bg-void-700/70 hover:text-mist-100"
        }`}
      >
        <Settings size={17} />
      </Link>
      <button
        onClick={handleLogout}
        title="Log out"
        aria-label="Log out"
        className="flex h-10 w-10 items-center justify-center rounded-xl text-mist-400 transition hover:bg-rose-500/10 hover:text-rose-500"
      >
        <LogOut size={16} />
      </button>
    </nav>
  );
}
