"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/utils/apiFetch";

interface DiscoveryRow {
  _id: string;
  text: string;
  createdAt: string;
  node: { _id: string; title: string; slug: string } | null;
}

export default function DiscoveriesPage() {
  const [discoveries, setDiscoveries] = useState<DiscoveryRow[]>([]);
  const router = useRouter();

  useEffect(() => {
    apiFetch<{ discoveries: DiscoveryRow[] }>("/api/discoveries").then((d) => setDiscoveries(d.discoveries));
  }, []);

  return (
    <main className="h-screen w-screen overflow-y-auto bg-atmosphere bg-grid px-6 py-16 md:pl-28">
      <div className="mx-auto max-w-2xl">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">Things I&apos;ve learned</p>
        <h1 className="mb-8 font-serif text-3xl text-mist-100">Discoveries</h1>

        {discoveries.length === 0 && (
          <div className="flex flex-col items-center py-20 text-center">
            <Sparkles className="mb-3 text-mist-500" size={22} />
            <p className="text-sm text-mist-400">Nothing recorded yet.</p>
          </div>
        )}

        <div className="space-y-3">
          {discoveries.map((d, i) => (
            <motion.button
              key={d._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.4) }}
              onClick={() => d.node && router.push(`/?node=${d.node._id}`)}
              className="w-full rounded-xl border border-ember-500/20 bg-ember-500/[0.04] p-5 text-left transition hover:border-ember-500/40"
            >
              <Sparkles size={13} className="mb-2 text-ember-400" />
              <p className="font-serif text-[15px] italic leading-relaxed text-mist-100">“{d.text}”</p>
              <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wide text-mist-400">
                <span>{d.node?.title ?? "Unknown node"}</span>
                <span>{new Date(d.createdAt).toLocaleDateString()}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </main>
  );
}
