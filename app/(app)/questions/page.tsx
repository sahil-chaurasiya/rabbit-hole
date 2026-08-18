"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { HelpCircle } from "lucide-react";
import { apiFetch } from "@/lib/utils/apiFetch";
import { NODE_TYPE_CONFIG } from "@/lib/graph/nodeTypeConfig";
import type { NodeType, QuestionStatus } from "@/types/graph";

interface QuestionRow {
  _id: string;
  text: string;
  status: QuestionStatus;
  createdAt: string;
  nodeId: string;
  nodeTitle: string;
  nodeType: NodeType;
}

const FILTERS: { key: QuestionStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "unanswered", label: "Unanswered" },
  { key: "partial", label: "Partially answered" },
  { key: "answered", label: "Answered" },
  { key: "abandoned", label: "Abandoned" },
];

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [filter, setFilter] = useState<QuestionStatus | "all">("unanswered");
  const router = useRouter();

  const load = useCallback(async (status: QuestionStatus | "all") => {
    const data = await apiFetch<{ questions: QuestionRow[] }>(
      `/api/questions${status !== "all" ? `?status=${status}` : ""}`
    );
    setQuestions(data.questions);
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  return (
    <main className="h-screen w-screen overflow-y-auto bg-atmosphere bg-grid px-6 py-16 md:pl-28">
      <div className="mx-auto max-w-2xl">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">Backlog of curiosity</p>
        <h1 className="mb-6 font-serif text-3xl text-mist-100">Questions</h1>

        <div className="mb-8 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wide transition ${
                filter === f.key
                  ? "border-ember-500/40 bg-ember-500/10 text-ember-400"
                  : "border-void-600 text-mist-400 hover:text-mist-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {questions.length === 0 && (
          <div className="flex flex-col items-center py-20 text-center">
            <HelpCircle className="mb-3 text-mist-500" size={22} />
            <p className="text-sm text-mist-400">Nothing here yet.</p>
          </div>
        )}

        <div className="space-y-2.5">
          {questions.map((q, i) => {
            const cfg = NODE_TYPE_CONFIG[q.nodeType];
            return (
              <motion.button
                key={q._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.4) }}
                onClick={() => router.push(`/?node=${q.nodeId}`)}
                className="flex w-full items-start gap-3 rounded-xl border border-void-700 bg-void-850/50 p-4 text-left transition hover:border-void-500 hover:bg-void-800/50"
              >
                <div
                  className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      q.status === "unanswered"
                        ? "#d9a466"
                        : q.status === "partial"
                          ? "#8fabc7"
                          : q.status === "answered"
                            ? "#7c9a7e"
                            : "#333d4d",
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-snug text-mist-100">{q.text}</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-mist-400">
                    {cfg?.label} &middot; {q.nodeTitle}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
