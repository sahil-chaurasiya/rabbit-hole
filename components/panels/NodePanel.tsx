"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Star,
  Plus,
  Trash2,
  ExternalLink,
  Sparkles,
  HelpCircle,
  BookMarked,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/utils/apiFetch";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { NODE_TYPE_CONFIG, NODE_TYPE_LIST } from "@/lib/graph/nodeTypeConfig";
import { useToast } from "@/components/ui/Toast";
import type { NodeType, QuestionStatus } from "@/types/graph";

interface NodeDetail {
  _id: string;
  title: string;
  type: NodeType;
  summary?: string;
  notes?: string;
  tags: string[];
  favourite: boolean;
  createdAt: string;
  lastVisitedAt?: string;
  rabbitHoles: { _id: string; title: string; slug: string; accent: string }[];
  questions: { _id: string; text: string; status: QuestionStatus; createdAt: string }[];
  sourceRefs: {
    _id: string;
    source: { _id: string; title: string; url?: string; type: string; hostname?: string };
  }[];
  discoveryRefs: { _id: string; discovery: { _id: string; text: string } }[];
}

interface ConnectionRef {
  _id: string;
  source?: { _id: string; title: string; type: string };
  target?: { _id: string; title: string; type: string };
  relationship: string;
}

interface NodePanelProps {
  nodeId: string | null;
  onClose: () => void;
  onNodeUpdated: () => void;
  onNodeDeleted: (id: string) => void;
  onNavigate: (id: string) => void;
}

export function NodePanel({ nodeId, onClose, onNodeUpdated, onNodeDeleted, onNavigate }: NodePanelProps) {
  const [node, setNode] = useState<NodeDetail | null>(null);
  const [outgoing, setOutgoing] = useState<ConnectionRef[]>([]);
  const [incoming, setIncoming] = useState<ConnectionRef[]>([]);
  const [loading, setLoading] = useState(false);
  const [newQuestion, setNewQuestion] = useState("");
  const [newSourceTitle, setNewSourceTitle] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newDiscovery, setNewDiscovery] = useState("");
  const [newTag, setNewTag] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const toast = useToast();

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const data = await apiFetch<{ node: NodeDetail; outgoing: ConnectionRef[]; incoming: ConnectionRef[] }>(
        `/api/nodes/${id}`
      );
      setNode(data.node);
      setOutgoing(data.outgoing);
      setIncoming(data.incoming);
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to load node", "error");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (nodeId) {
      setConfirmDelete(false);
      load(nodeId);
    } else {
      setNode(null);
    }
  }, [nodeId, load]);

  const patchNode = useCallback(
    async (fields: Record<string, unknown>) => {
      if (!nodeId) return;
      try {
        await apiFetch(`/api/nodes/${nodeId}`, { method: "PATCH", body: JSON.stringify(fields) });
        onNodeUpdated();
      } catch (err) {
        toast.push(err instanceof ApiError ? err.message : "Failed to save", "error");
      }
    },
    [nodeId, onNodeUpdated, toast]
  );

  const debouncedPatch = useDebouncedCallback(patchNode, 700);

  if (!nodeId) return null;

  const config = node ? NODE_TYPE_CONFIG[node.type] : null;

  async function addQuestion() {
    if (!newQuestion.trim() || !nodeId) return;
    try {
      await apiFetch("/api/questions", {
        method: "POST",
        body: JSON.stringify({ nodeId, text: newQuestion.trim() }),
      });
      setNewQuestion("");
      load(nodeId);
      toast.push("Question added", "success");
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to add question", "error");
    }
  }

  async function updateQuestionStatus(questionId: string, status: QuestionStatus) {
    if (!nodeId) return;
    await apiFetch(`/api/questions/${questionId}`, {
      method: "PATCH",
      body: JSON.stringify({ nodeId, status }),
    });
    load(nodeId);
  }

  async function deleteQuestion(questionId: string) {
    if (!nodeId) return;
    await apiFetch(`/api/questions/${questionId}`, {
      method: "DELETE",
      body: JSON.stringify({ nodeId }),
    });
    load(nodeId);
  }

  async function addSource() {
    if (!newSourceTitle.trim() || !nodeId) return;
    try {
      await apiFetch("/api/sources", {
        method: "POST",
        body: JSON.stringify({
          nodeId,
          title: newSourceTitle.trim(),
          url: newSourceUrl.trim() || undefined,
          type: "website",
        }),
      });
      setNewSourceTitle("");
      setNewSourceUrl("");
      load(nodeId);
      toast.push("Source saved", "success");
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to save source", "error");
    }
  }

  async function removeSource(sourceId: string) {
    if (!nodeId) return;
    await apiFetch(`/api/sources/${sourceId}`, { method: "DELETE" });
    load(nodeId);
  }

  async function addDiscovery() {
    if (!newDiscovery.trim() || !nodeId) return;
    try {
      await apiFetch("/api/discoveries", {
        method: "POST",
        body: JSON.stringify({ nodeId, text: newDiscovery.trim() }),
      });
      setNewDiscovery("");
      load(nodeId);
      toast.push("Discovery recorded", "success");
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to record discovery", "error");
    }
  }

  async function removeDiscovery(discoveryId: string) {
    if (!nodeId) return;
    await apiFetch(`/api/discoveries/${discoveryId}`, { method: "DELETE" });
    load(nodeId);
  }

  async function handleDelete() {
    if (!nodeId) return;
    try {
      await apiFetch(`/api/nodes/${nodeId}`, { method: "DELETE" });
      onNodeDeleted(nodeId);
      toast.push("Node deleted", "success");
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to delete", "error");
    }
  }

  function addTag() {
    if (!newTag.trim() || !node) return;
    const tags = Array.from(new Set([...node.tags, newTag.trim().toLowerCase()]));
    setNode({ ...node, tags });
    patchNode({ tags });
    setNewTag("");
  }

  function removeTag(tag: string) {
    if (!node) return;
    const tags = node.tags.filter((t) => t !== tag);
    setNode({ ...node, tags });
    patchNode({ tags });
  }

  return (
    <AnimatePresence>
      {nodeId && (
        <motion.aside
          initial={{ x: 440, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 440, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 32 }}
          className="fixed right-0 top-0 z-40 flex h-full w-full max-w-md flex-col border-l border-void-600/80 bg-void-900/95 shadow-soft backdrop-blur-lg md:max-w-[26rem]"
        >
          <div className="flex items-center justify-between border-b border-void-700 px-5 py-3.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-mist-400">
              {config?.label ?? "Node"}
            </span>
            <button
              onClick={onClose}
              aria-label="Close panel"
              className="rounded-md p-1.5 text-mist-400 hover:bg-void-700/60 hover:text-mist-100"
            >
              <X size={16} />
            </button>
          </div>

          {loading && !node && (
            <div className="flex-1 space-y-3 p-5">
              <div className="h-6 w-2/3 animate-pulse rounded bg-void-700/60" />
              <div className="h-4 w-full animate-pulse rounded bg-void-700/40" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-void-700/40" />
            </div>
          )}

          {node && (
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {/* Title */}
              <textarea
                defaultValue={node.title}
                rows={1}
                onChange={(e) => debouncedPatch({ title: e.target.value })}
                className="w-full resize-none bg-transparent font-serif text-xl leading-snug text-mist-100 outline-none"
              />

              {/* Type selector */}
              <div className="mt-3 flex flex-wrap gap-1">
                {NODE_TYPE_LIST.map(([key, cfg]) => (
                  <button
                    key={key}
                    onClick={() => {
                      setNode({ ...node, type: key });
                      patchNode({ type: key });
                    }}
                    className={`rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition ${
                      node.type === key
                        ? "bg-ember-500/15 text-ember-400"
                        : "text-mist-400 hover:bg-void-700/60 hover:text-mist-200"
                    }`}
                  >
                    {cfg.label}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setNode({ ...node, favourite: !node.favourite });
                    patchNode({ favourite: !node.favourite });
                  }}
                  className={`ml-auto flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition ${
                    node.favourite ? "text-ember-400" : "text-mist-400 hover:text-mist-200"
                  }`}
                >
                  <Star size={12} fill={node.favourite ? "currentColor" : "none"} />
                </button>
              </div>

              {/* Summary */}
              <textarea
                defaultValue={node.summary}
                placeholder="A short summary..."
                rows={2}
                onChange={(e) => debouncedPatch({ summary: e.target.value })}
                className="mt-4 w-full resize-none rounded-lg border border-void-700 bg-void-850/60 p-3 text-[13px] leading-relaxed text-mist-300 outline-none placeholder:text-mist-400/50 focus:border-void-600"
              />

              {/* Tags */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {node.tags.map((tag) => (
                  <span
                    key={tag}
                    className="group flex items-center gap-1 rounded-full border border-void-600 px-2 py-0.5 font-mono text-[10px] text-mist-300"
                  >
                    {tag}
                    <button onClick={() => removeTag(tag)} className="text-mist-500 hover:text-rose-500">
                      <X size={9} />
                    </button>
                  </span>
                ))}
                <input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTag()}
                  placeholder="+ tag"
                  className="w-16 bg-transparent font-mono text-[10px] text-mist-300 outline-none placeholder:text-mist-500"
                />
              </div>

              {/* Notes */}
              <Section title="Notes">
                <textarea
                  defaultValue={node.notes}
                  placeholder="Write in Markdown — headings, **bold**, *italics*, lists, > quotes, `code`..."
                  rows={6}
                  onChange={(e) => debouncedPatch({ notes: e.target.value })}
                  className="w-full resize-none rounded-lg border border-void-700 bg-void-850/60 p-3 font-mono text-[12.5px] leading-relaxed text-mist-200 outline-none placeholder:text-mist-400/50 focus:border-void-600"
                />
              </Section>

              {/* Questions */}
              <Section title="Questions" icon={HelpCircle}>
                <div className="space-y-2">
                  {node.questions.map((q) => (
                    <div key={q._id} className="flex items-start gap-2 rounded-lg border border-void-700 bg-void-850/40 p-2.5">
                      <select
                        value={q.status}
                        onChange={(e) => updateQuestionStatus(q._id, e.target.value as QuestionStatus)}
                        className="mt-0.5 rounded border border-void-600 bg-void-900 px-1 py-0.5 font-mono text-[9px] uppercase text-mist-300 outline-none"
                      >
                        <option value="unanswered">Unanswered</option>
                        <option value="partial">Partial</option>
                        <option value="answered">Answered</option>
                        <option value="abandoned">Abandoned</option>
                      </select>
                      <p className="flex-1 text-[12.5px] leading-snug text-mist-200">{q.text}</p>
                      <button onClick={() => deleteQuestion(q._id)} className="text-mist-500 hover:text-rose-500">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-1.5">
                    <input
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addQuestion()}
                      placeholder="Explore this question..."
                      className="flex-1 rounded-lg border border-void-700 bg-transparent px-3 py-2 text-[12.5px] text-mist-200 outline-none placeholder:text-mist-400/50"
                    />
                    <button
                      onClick={addQuestion}
                      className="rounded-lg border border-void-700 px-2.5 text-mist-300 hover:bg-void-700/50"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </Section>

              {/* Discoveries */}
              <Section title="Discoveries" icon={Sparkles}>
                <div className="space-y-2">
                  {node.discoveryRefs.map((ref) => (
                    <div
                      key={ref._id}
                      className="flex items-start gap-2 rounded-lg border border-ember-500/20 bg-ember-500/[0.04] p-2.5"
                    >
                      <p className="flex-1 text-[12.5px] italic leading-snug text-mist-100">
                        “{ref.discovery.text}”
                      </p>
                      <button
                        onClick={() => removeDiscovery(ref.discovery._id)}
                        className="text-mist-500 hover:text-rose-500"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-1.5">
                    <input
                      value={newDiscovery}
                      onChange={(e) => setNewDiscovery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addDiscovery()}
                      placeholder="Something I learned that changed how I understood this..."
                      className="flex-1 rounded-lg border border-void-700 bg-transparent px-3 py-2 text-[12.5px] text-mist-200 outline-none placeholder:text-mist-400/50"
                    />
                    <button
                      onClick={addDiscovery}
                      className="rounded-lg border border-void-700 px-2.5 text-mist-300 hover:bg-void-700/50"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </Section>

              {/* Sources */}
              <Section title="Sources" icon={BookMarked}>
                <div className="space-y-2">
                  {node.sourceRefs.map((ref) => (
                    <div
                      key={ref._id}
                      className="flex items-start gap-2 rounded-lg border border-void-700 bg-void-850/40 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] text-mist-100">{ref.source.title}</p>
                        {ref.source.hostname && (
                          <p className="truncate font-mono text-[10px] text-mist-400">{ref.source.hostname}</p>
                        )}
                      </div>
                      {ref.source.url && (
                        <a href={ref.source.url} target="_blank" rel="noreferrer" className="text-mist-400 hover:text-signal-400">
                          <ExternalLink size={12} />
                        </a>
                      )}
                      <button onClick={() => removeSource(ref.source._id)} className="text-mist-500 hover:text-rose-500">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <input
                      value={newSourceTitle}
                      onChange={(e) => setNewSourceTitle(e.target.value)}
                      placeholder="Source title"
                      className="w-full rounded-lg border border-void-700 bg-transparent px-3 py-2 text-[12.5px] text-mist-200 outline-none placeholder:text-mist-400/50"
                    />
                    <div className="flex gap-1.5">
                      <input
                        value={newSourceUrl}
                        onChange={(e) => setNewSourceUrl(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addSource()}
                        placeholder="https:// (optional)"
                        className="flex-1 rounded-lg border border-void-700 bg-transparent px-3 py-2 text-[12.5px] text-mist-200 outline-none placeholder:text-mist-400/50"
                      />
                      <button onClick={addSource} className="rounded-lg border border-void-700 px-2.5 text-mist-300 hover:bg-void-700/50">
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </Section>

              {/* Connections */}
              <Section title="Connections">
                <div className="space-y-1.5">
                  {outgoing.map(
                    (edge) =>
                      edge.target && (
                        <button
                          key={edge._id}
                          onClick={() => onNavigate(edge.target!._id)}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-mist-300 hover:bg-void-700/40"
                        >
                          <ArrowUpRight size={12} className="shrink-0 text-signal-400" />
                          <span className="truncate">{edge.target.title}</span>
                          <span className="ml-auto font-mono text-[9px] text-mist-500">{edge.relationship}</span>
                        </button>
                      )
                  )}
                  {incoming.map(
                    (edge) =>
                      edge.source && (
                        <button
                          key={edge._id}
                          onClick={() => onNavigate(edge.source!._id)}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-mist-300 hover:bg-void-700/40"
                        >
                          <ArrowDownLeft size={12} className="shrink-0 text-ember-400" />
                          <span className="truncate">{edge.source.title}</span>
                          <span className="ml-auto font-mono text-[9px] text-mist-500">{edge.relationship}</span>
                        </button>
                      )
                  )}
                  {outgoing.length === 0 && incoming.length === 0 && (
                    <p className="text-[12px] text-mist-500">No connections yet.</p>
                  )}
                </div>
              </Section>

              {/* Rabbit Holes */}
              {node.rabbitHoles.length > 0 && (
                <Section title="Rabbit Holes">
                  <div className="flex flex-wrap gap-1.5">
                    {node.rabbitHoles.map((rh) => (
                      <a
                        key={rh._id}
                        href={`/holes/${rh.slug}`}
                        className="rounded-full border border-void-600 px-2.5 py-1 font-mono text-[10px] text-mist-300 hover:border-ember-500/40 hover:text-ember-400"
                      >
                        {rh.title}
                      </a>
                    ))}
                  </div>
                </Section>
              )}

              {/* Meta */}
              <div className="mt-6 space-y-1 border-t border-void-700 pt-4 font-mono text-[10px] text-mist-500">
                <p>Created {new Date(node.createdAt).toLocaleDateString()}</p>
                {node.lastVisitedAt && <p>Last visited {new Date(node.lastVisitedAt).toLocaleDateString()}</p>}
              </div>

              {/* Delete */}
              <div className="mt-6 border-t border-void-700 pt-4">
                {!confirmDelete ? (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 text-[12px] text-mist-500 hover:text-rose-500"
                  >
                    <Trash2 size={12} /> Delete node
                  </button>
                ) : (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3">
                    <p className="text-[12.5px] text-mist-200">
                      This will remove {outgoing.length + incoming.length} connection
                      {outgoing.length + incoming.length === 1 ? "" : "s"} and its place in{" "}
                      {node.rabbitHoles.length} Rabbit Hole{node.rabbitHoles.length === 1 ? "" : "s"}.
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={handleDelete}
                        className="rounded-md bg-rose-500/20 px-3 py-1.5 text-[12px] text-rose-400 hover:bg-rose-500/30"
                      >
                        Delete permanently
                      </button>
                      <button
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-md px-3 py-1.5 text-[12px] text-mist-400 hover:bg-void-700/50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ size?: number }>;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-6">
      <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-mist-400">
        {Icon && <Icon size={11} />}
        {title}
      </div>
      {children}
    </div>
  );
}
