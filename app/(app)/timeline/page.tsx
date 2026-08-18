"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/utils/apiFetch";
import { NODE_TYPE_CONFIG } from "@/lib/graph/nodeTypeConfig";
import type { GraphNode } from "@/types/graph";

export default function TimelinePage() {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const router = useRouter();

  useEffect(() => {
    apiFetch<{ nodes: GraphNode[] }>("/api/nodes").then((d) => setNodes(d.nodes));
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, GraphNode[]>();
    for (const n of nodes) {
      const date = new Date(n.createdAt);
      const key = date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(n);
    }
    return Array.from(map.entries()).sort(
      (a, b) => new Date(b[1][0].createdAt).getTime() - new Date(a[1][0].createdAt).getTime()
    );
  }, [nodes]);

  return (
    <main className="h-screen w-screen overflow-y-auto bg-atmosphere bg-grid px-6 py-16 md:pl-28">
      <div className="mx-auto max-w-3xl">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">How curiosity grew</p>
        <h1 className="mb-10 font-serif text-3xl text-mist-100">Timeline</h1>

        {groups.length === 0 && <p className="text-sm text-mist-400">Nothing to show yet.</p>}

        <div className="relative border-l border-void-700 pl-8">
          {groups.map(([month, monthNodes], gi) => (
            <motion.div
              key={month}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(gi * 0.05, 0.4) }}
              className="relative mb-10"
            >
              <div className="absolute -left-[35px] top-1 h-2 w-2 rounded-full bg-ember-400" />
              <h2 className="mb-3 font-mono text-[11px] uppercase tracking-widest text-mist-400">{month}</h2>
              <div className="flex flex-wrap gap-2">
                {monthNodes.map((n) => {
                  const cfg = NODE_TYPE_CONFIG[n.type];
                  const Icon = cfg?.icon;
                  return (
                    <button
                      key={n.id}
                      onClick={() => router.push(`/?node=${n.id}`)}
                      className="flex items-center gap-1.5 rounded-full border border-void-600 bg-void-850/60 px-3 py-1.5 text-[12.5px] text-mist-200 transition hover:border-void-500 hover:bg-void-800/70"
                    >
                      {Icon && <Icon size={11} className="text-mist-400" />}
                      {n.title}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  );
}
