"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  Layers,
  Shuffle,
  Clock,
  Star,
  Focus,
  RotateCcw,
  Tag,
  HelpCircle,
  Settings,
  Keyboard,
} from "lucide-react";
import { apiFetch } from "@/lib/utils/apiFetch";
import { NODE_TYPE_CONFIG } from "@/lib/graph/nodeTypeConfig";
import type { NodeType } from "@/types/graph";

interface SearchResults {
  nodes: { _id: string; title: string; type: NodeType }[];
  rabbitHoles: { _id: string; title: string; slug: string; startingQuestion: string }[];
  sources: { _id: string; title: string; url?: string }[];
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateNode: () => void;
  onCreateRabbitHole: () => void;
  onJumpToNode: (id: string) => void;
  onRandomNode: () => void;
  onResetGraph: () => void;
  onToggleLabels: () => void;
  onToggleMinimap: () => void;
  onShowShortcuts: () => void;
}

export function CommandPalette(props: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>({ nodes: [], rabbitHoles: [], sources: [] });

  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults({ nodes: [], rabbitHoles: [], sources: [] });
      return;
    }
    const data = await apiFetch<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`);
    setResults(data);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => runSearch(query), 180);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  useEffect(() => {
    if (!props.open) setQuery("");
  }, [props.open]);

  function close() {
    props.onOpenChange(false);
  }

  return (
    <AnimatePresence>
      {props.open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center bg-void-950/70 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-void-600 bg-void-850/97 shadow-soft"
          >
            <Command shouldFilter={false} className="flex flex-col">
              <div className="flex items-center gap-2 border-b border-void-700 px-4">
                <Search size={15} className="text-mist-400" />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search nodes, Rabbit Holes, sources — or run a command..."
                  className="w-full bg-transparent py-3.5 text-[14px] text-mist-100 outline-none placeholder:text-mist-400/60"
                />
              </div>
              <Command.List className="max-h-[60vh] overflow-y-auto p-2">
                <Command.Empty className="px-3 py-6 text-center text-[13px] text-mist-500">
                  No results.
                </Command.Empty>

                {results.nodes.length > 0 && (
                  <Command.Group heading="Nodes" className="px-1 py-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-mist-500">
                    {results.nodes.map((n) => {
                      const cfg = NODE_TYPE_CONFIG[n.type];
                      const Icon = cfg?.icon ?? HelpCircle;
                      return (
                        <Command.Item
                          key={n._id}
                          onSelect={() => {
                            props.onJumpToNode(n._id);
                            close();
                          }}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-mist-200 aria-selected:bg-void-700/60"
                        >
                          <Icon size={14} className="text-mist-400" />
                          {n.title}
                        </Command.Item>
                      );
                    })}
                  </Command.Group>
                )}

                {results.rabbitHoles.length > 0 && (
                  <Command.Group heading="Rabbit Holes" className="px-1 py-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-mist-500">
                    {results.rabbitHoles.map((r) => (
                      <Command.Item
                        key={r._id}
                        onSelect={() => {
                          router.push(`/holes/${r.slug}`);
                          close();
                        }}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-mist-200 aria-selected:bg-void-700/60"
                      >
                        <Layers size={14} className="text-mist-400" />
                        {r.title}
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {!query && (
                  <Command.Group heading="Commands" className="px-1 py-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-mist-500">
                    <CommandRow icon={Plus} label="Create node" shortcut="N" onSelect={() => { props.onCreateNode(); close(); }} />
                    <CommandRow icon={Layers} label="Create Rabbit Hole" shortcut="R" onSelect={() => { props.onCreateRabbitHole(); close(); }} />
                    <CommandRow icon={Shuffle} label="Take me somewhere" onSelect={() => { props.onRandomNode(); close(); }} />
                    <CommandRow icon={Clock} label="Open recently visited" onSelect={() => { router.push("/timeline"); close(); }} />
                    <CommandRow icon={Star} label="Open favourites" onSelect={() => { router.push("/?favourites=true"); close(); }} />
                    <CommandRow icon={HelpCircle} label="Open unresolved questions" onSelect={() => { router.push("/questions"); close(); }} />
                    <CommandRow icon={Tag} label="Open discoveries" onSelect={() => { router.push("/discoveries"); close(); }} />
                    <CommandRow icon={RotateCcw} label="Reset graph camera" onSelect={() => { props.onResetGraph(); close(); }} />
                    <CommandRow icon={Focus} label="Toggle relationship labels" onSelect={() => { props.onToggleLabels(); close(); }} />
                    <CommandRow icon={Focus} label="Toggle minimap" onSelect={() => { props.onToggleMinimap(); close(); }} />
                    <CommandRow icon={Settings} label="Settings" onSelect={() => { router.push("/settings"); close(); }} />
                    <CommandRow icon={Keyboard} label="Keyboard shortcuts" onSelect={() => { props.onShowShortcuts(); close(); }} />
                  </Command.Group>
                )}
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CommandRow({
  icon: Icon,
  label,
  shortcut,
  onSelect,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  shortcut?: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-mist-200 aria-selected:bg-void-700/60"
    >
      <Icon size={14} className="text-mist-400" />
      <span className="flex-1">{label}</span>
      {shortcut && (
        <kbd className="rounded border border-void-600 px-1.5 py-0.5 font-mono text-[10px] text-mist-500">
          {shortcut}
        </kbd>
      )}
    </Command.Item>
  );
}
