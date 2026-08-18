"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NODE_TYPE_LIST } from "@/lib/graph/nodeTypeConfig";
import type { NodeType } from "@/types/graph";

interface ComposerProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, type: NodeType) => void;
  defaultType?: NodeType;
  contextLabel?: string;
}

export function Composer({ open, onClose, onCreate, defaultType = "concept", contextLabel }: ComposerProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<NodeType>(defaultType);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle("");
      setType(defaultType);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, defaultType]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && open) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title.trim(), type);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-void-950/60 pt-[18vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-void-600 bg-void-850/95 shadow-soft"
          >
            {contextLabel && (
              <div className="border-b border-void-700 px-4 py-2 font-mono text-[10px] uppercase tracking-wide text-mist-400">
                {contextLabel}
              </div>
            )}
            <input
              ref={inputRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What are you curious about?"
              className="w-full bg-transparent px-4 py-4 text-[15px] text-mist-100 outline-none placeholder:text-mist-400/60"
            />
            <div className="flex items-center justify-between gap-2 border-t border-void-700 px-3 py-2">
              <div className="flex flex-wrap gap-1">
                {NODE_TYPE_LIST.map(([key, cfg]) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setType(key)}
                    className={`rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition ${
                      type === key
                        ? "bg-ember-500/15 text-ember-400"
                        : "text-mist-400 hover:bg-void-700/60 hover:text-mist-200"
                    }`}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-void-700 px-3 py-2">
              <span className="font-mono text-[10px] text-mist-400">Enter to create · Esc to cancel</span>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
