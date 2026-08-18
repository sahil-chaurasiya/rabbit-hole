"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/utils/apiFetch";
import { useToast } from "@/components/ui/Toast";
import { MindGraph } from "@/components/graph/MindGraph";
import { NODE_TYPE_CONFIG } from "@/lib/graph/nodeTypeConfig";
import type { RabbitHoleStatus } from "@/types/graph";

type Tab = "graph" | "journey" | "discoveries" | "sources";

interface HoleDetail {
  rabbitHole: {
    _id: string;
    title: string;
    slug: string;
    startingQuestion: string;
    description?: string;
    status: RabbitHoleStatus;
    accent: string;
  };
  discoveries: { _id: string; text: string; node: { title: string } }[];
  sources: { _id: string; title: string; url?: string; type: string }[];
  explorationPath: {
    _id: string;
    node: { _id: string; title: string; type: string } | null;
    visitedAt: string;
  }[];
}

export default function RabbitHoleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState<HoleDetail | null>(null);
  const [tab, setTab] = useState<Tab>("graph");

  const load = useCallback(async () => {
    try {
      const d = await apiFetch<HoleDetail>(`/api/holes/${params.id}`);
      setData(d);
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to load", "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(status: RabbitHoleStatus) {
    if (!data) return;
    await apiFetch(`/api/holes/${params.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center bg-atmosphere text-mist-400">Loading...</div>;
  }

  return (
    <main className="h-screen w-screen overflow-hidden bg-atmosphere">
      <header className="absolute left-0 right-0 top-0 z-20 flex items-center gap-4 border-b border-void-700/60 bg-void-900/70 px-6 py-3 backdrop-blur-md md:pl-28">
        <button onClick={() => router.push("/holes")} className="text-mist-400 hover:text-mist-100">
          <ArrowLeft size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-base text-mist-100">{data.rabbitHole.title}</h1>
          <p className="truncate text-[12px] text-mist-400">{data.rabbitHole.startingQuestion}</p>
        </div>
        <select
          value={data.rabbitHole.status}
          onChange={(e) => updateStatus(e.target.value as RabbitHoleStatus)}
          className="rounded-lg border border-void-600 bg-void-850 px-2.5 py-1.5 font-mono text-[11px] uppercase text-mist-300 outline-none"
        >
          <option value="exploring">Exploring</option>
          <option value="paused">Paused</option>
          <option value="satisfied">Satisfied</option>
          <option value="never-ending">Never Ending</option>
        </select>
        <div className="flex gap-1 rounded-full border border-void-600 bg-void-850/80 p-1">
          {(["graph", "journey", "discoveries", "sources"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-3 py-1 font-mono text-[10.5px] uppercase tracking-wide transition ${
                tab === t ? "bg-ember-500/15 text-ember-400" : "text-mist-400 hover:text-mist-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <div className="h-full w-full pt-14">
        {tab === "graph" && <MindGraph rabbitHoleId={data.rabbitHole._id} />}

        {tab === "journey" && <JourneyView path={data.explorationPath} />}

        {tab === "discoveries" && (
          <div className="mx-auto h-full max-w-2xl overflow-y-auto px-6 py-10 md:pl-8">
            {data.discoveries.length === 0 && (
              <p className="text-center text-sm text-mist-500">No discoveries recorded yet.</p>
            )}
            <div className="space-y-3">
              {data.discoveries.map((d) => (
                <div key={d._id} className="rounded-xl border border-ember-500/20 bg-ember-500/[0.04] p-4">
                  <Sparkles size={13} className="mb-2 text-ember-400" />
                  <p className="font-serif text-[15px] italic leading-snug text-mist-100">“{d.text}”</p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-mist-400">{d.node?.title}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "sources" && (
          <div className="mx-auto h-full max-w-2xl overflow-y-auto px-6 py-10 md:pl-8">
            {data.sources.length === 0 && (
              <p className="text-center text-sm text-mist-500">No sources saved yet.</p>
            )}
            <div className="space-y-2">
              {data.sources.map((s) => (
                <div key={s._id} className="flex items-center justify-between rounded-xl border border-void-700 bg-void-850/40 p-3.5">
                  <div>
                    <p className="text-[13px] text-mist-100">{s.title}</p>
                    <p className="font-mono text-[10px] uppercase text-mist-400">{s.type}</p>
                  </div>
                  {s.url && (
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-mist-400 hover:text-signal-400">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function JourneyView({
  path,
}: {
  path: { _id: string; node: { _id: string; title: string; type: string } | null; visitedAt: string }[];
}) {
  return (
    <div className="mx-auto h-full max-w-2xl overflow-y-auto px-6 py-10 md:pl-8">
      {path.length === 0 && <p className="text-center text-sm text-mist-500">No journey recorded yet.</p>}
      <div className="relative ml-3 border-l border-void-700 pl-6">
        {path.map((step, i) => {
          if (!step.node) return null;
          const cfg = NODE_TYPE_CONFIG[step.node.type as keyof typeof NODE_TYPE_CONFIG];
          const Icon = cfg?.icon;
          return (
            <motion.div
              key={step._id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              className="relative mb-6 last:mb-0"
            >
              <div className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border border-void-600 bg-void-900">
                {Icon && <Icon size={9} />}
              </div>
              <p className="font-mono text-[10px] text-mist-500">
                {new Date(step.visitedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              <p className="mt-0.5 font-serif text-[15px] text-mist-100">{step.node.title}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
