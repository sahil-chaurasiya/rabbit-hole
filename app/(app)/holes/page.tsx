"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Compass } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/utils/apiFetch";
import { useToast } from "@/components/ui/Toast";
import type { RabbitHoleSummary, RabbitHoleStatus } from "@/types/graph";

const STATUS_LABEL: Record<RabbitHoleStatus, string> = {
  exploring: "Exploring",
  paused: "Paused",
  satisfied: "Satisfied",
  "never-ending": "Never Ending",
};

const ACCENTS: Record<string, string> = {
  ember: "#d9a466",
  signal: "#8fabc7",
  moss: "#7c9a7e",
  rose: "#b9707d",
};

function HolesPageInner() {
  const [holes, setHoles] = useState<RabbitHoleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const load = useCallback(async () => {
    const data = await apiFetch<{ rabbitHoles: RabbitHoleSummary[] }>("/api/holes");
    setHoles(data.rabbitHoles);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get("create") === "true") setCreating(true);
  }, [searchParams]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !question.trim()) return;
    try {
      const data = await apiFetch<{ rabbitHole: { slug: string } }>("/api/holes", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), startingQuestion: question.trim() }),
      });
      toast.push("Rabbit Hole created", "success");
      router.push(`/holes/${data.rabbitHole.slug}`);
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to create", "error");
    }
  }

  return (
    <main className="h-screen w-screen overflow-y-auto bg-atmosphere bg-grid px-6 py-16 md:pl-28">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">
              Explorations
            </p>
            <h1 className="font-serif text-3xl text-mist-100">Rabbit Holes</h1>
          </div>
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 rounded-full border border-void-600 bg-void-800/80 px-4 py-2 text-sm text-mist-100 shadow-soft transition hover:border-ember-500/40"
          >
            <Plus size={15} /> New Rabbit Hole
          </button>
        </div>

        {creating && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleCreate}
            className="mb-8 rounded-2xl border border-void-600 bg-void-850/70 p-5"
          >
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Rabbit Hole title — e.g. Fall of Yugoslavia"
              className="w-full bg-transparent font-serif text-lg text-mist-100 outline-none placeholder:text-mist-400/50"
            />
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Starting question — e.g. Why did Yugoslavia collapse?"
              className="mt-2 w-full bg-transparent text-sm text-mist-300 outline-none placeholder:text-mist-400/40"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-lg px-3 py-1.5 text-[13px] text-mist-400 hover:bg-void-700/50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-ember-500/15 px-3 py-1.5 text-[13px] text-ember-400 hover:bg-ember-500/25"
              >
                Begin
              </button>
            </div>
          </motion.form>
        )}

        {!loading && holes.length === 0 && !creating && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-void-600 py-24 text-center">
            <Compass className="mb-3 text-mist-500" size={22} />
            <p className="font-serif text-lg text-mist-200">No explorations yet.</p>
            <p className="mt-1 text-sm text-mist-400">Start one to begin mapping your curiosity.</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {holes.map((hole, i) => (
            <motion.button
              key={hole._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => router.push(`/holes/${hole.slug}`)}
              className="group relative overflow-hidden rounded-2xl border border-void-600 bg-void-850/60 p-5 text-left transition hover:border-void-500 hover:bg-void-800/60"
            >
              <div
                className="absolute left-0 top-0 h-full w-[3px]"
                style={{ backgroundColor: ACCENTS[hole.accent] ?? ACCENTS.ember }}
              />
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wide text-mist-400">
                  {STATUS_LABEL[hole.status]}
                </span>
                <span className="font-mono text-[10px] text-mist-500">{hole.nodeCount} nodes</span>
              </div>
              <h3 className="font-serif text-lg text-mist-100">{hole.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-[13px] text-mist-400">{hole.startingQuestion}</p>
            </motion.button>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function HolesPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-atmosphere" />}>
      <HolesPageInner />
    </Suspense>
  );
}
