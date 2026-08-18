"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/utils/apiFetch";

interface Stats {
  totals: {
    nodes: number;
    edges: number;
    rabbitHoles: number;
    sources: number;
    discoveries: number;
    questionsAsked: number;
    questionsAnswered: number;
  };
  mostConnectedConcepts: { title: string; type: string; connections: number }[];
  categoryBreakdown: { type: string; count: number }[];
  activity: { date: string; count: number }[];
  mostExploredRabbitHole: { title: string; steps: number } | null;
}

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    apiFetch<Stats>("/api/stats").then(setStats);
  }, []);

  if (!stats) {
    return <div className="flex h-screen items-center justify-center bg-atmosphere text-mist-400">Loading...</div>;
  }

  const maxCategory = Math.max(1, ...stats.categoryBreakdown.map((c) => c.count));
  const maxConnections = Math.max(1, ...stats.mostConnectedConcepts.map((c) => c.connections));

  return (
    <main className="h-screen w-screen overflow-y-auto bg-atmosphere bg-grid px-6 py-16 md:pl-28">
      <div className="mx-auto max-w-4xl">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">A map of how you think</p>
        <h1 className="mb-10 font-serif text-3xl text-mist-100">Mind Statistics</h1>

        <div className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <Stat label="Nodes" value={stats.totals.nodes} />
          <Stat label="Connections" value={stats.totals.edges} />
          <Stat label="Rabbit Holes" value={stats.totals.rabbitHoles} />
          <Stat label="Sources saved" value={stats.totals.sources} />
          <Stat label="Discoveries" value={stats.totals.discoveries} />
          <Stat label="Questions asked" value={stats.totals.questionsAsked} />
          <Stat label="Questions answered" value={stats.totals.questionsAnswered} />
          {stats.mostExploredRabbitHole && (
            <Stat
              label="Deepest exploration"
              value={stats.mostExploredRabbitHole.steps}
              sublabel={stats.mostExploredRabbitHole.title}
            />
          )}
        </div>

        <section className="mb-12">
          <h2 className="mb-4 font-mono text-[11px] uppercase tracking-widest text-mist-400">
            Most connected concepts
          </h2>
          <div className="space-y-2">
            {stats.mostConnectedConcepts.map((c, i) => (
              <motion.div
                key={c.title}
                initial={{ opacity: 0, scaleX: 0.8 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ delay: i * 0.05 }}
                style={{ transformOrigin: "left" }}
                className="relative overflow-hidden rounded-lg border border-void-700 bg-void-850/40 px-4 py-2.5"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-ember-500/[0.08]"
                  style={{ width: `${(c.connections / maxConnections) * 100}%` }}
                />
                <div className="relative flex items-center justify-between text-[13px]">
                  <span className="text-mist-100">{c.title}</span>
                  <span className="font-mono text-[11px] text-mist-400">{c.connections}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-mono text-[11px] uppercase tracking-widest text-mist-400">
            What you&apos;re curious about
          </h2>
          <div className="space-y-2">
            {stats.categoryBreakdown.map((c) => (
              <div key={c.type} className="flex items-center gap-3">
                <span className="w-24 shrink-0 font-mono text-[11px] uppercase text-mist-400">{c.type}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-void-700/60">
                  <div
                    className="h-full rounded-full bg-signal-500/50"
                    style={{ width: `${(c.count / maxCategory) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-[11px] text-mist-500">{c.count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value, sublabel }: { label: string; value: number; sublabel?: string }) {
  return (
    <div className="rounded-2xl border border-void-700 bg-void-850/40 p-4">
      <p className="font-serif text-2xl text-mist-100">{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-mist-400">{label}</p>
      {sublabel && <p className="mt-0.5 truncate text-[11px] text-mist-500">{sublabel}</p>}
    </div>
  );
}
