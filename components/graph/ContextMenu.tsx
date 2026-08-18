"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  Focus,
  Plus,
  Link2,
  HelpCircle,
  BookMarked,
  Sparkles,
  Star,
  Shapes,
  Trash2,
} from "lucide-react";

export interface ContextMenuAction {
  key: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  danger?: boolean;
  onSelect: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  favourite: boolean;
  onOpen: () => void;
  onFocus: () => void;
  onCreateConnected: () => void;
  onConnectExisting: () => void;
  onAddQuestion: () => void;
  onAddSource: () => void;
  onAddDiscovery: () => void;
  onToggleFavourite: () => void;
  onChangeType: () => void;
  onDelete: () => void;
}

export function ContextMenu(props: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) props.onClose();
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items: ContextMenuAction[] = [
    { key: "open", label: "Open", icon: Eye, onSelect: props.onOpen },
    { key: "focus", label: "Focus", icon: Focus, onSelect: props.onFocus },
    { key: "create", label: "Create connected node", icon: Plus, onSelect: props.onCreateConnected },
    { key: "connect", label: "Connect to existing node", icon: Link2, onSelect: props.onConnectExisting },
    { key: "question", label: "Add question", icon: HelpCircle, onSelect: props.onAddQuestion },
    { key: "source", label: "Add source", icon: BookMarked, onSelect: props.onAddSource },
    { key: "discovery", label: "Add discovery", icon: Sparkles, onSelect: props.onAddDiscovery },
    {
      key: "fav",
      label: props.favourite ? "Remove favourite" : "Favourite",
      icon: Star,
      onSelect: props.onToggleFavourite,
    },
    { key: "type", label: "Change type", icon: Shapes, onSelect: props.onChangeType },
    { key: "delete", label: "Delete", icon: Trash2, danger: true, onSelect: props.onDelete },
  ];

  return (
    <AnimatePresence>
      <motion.div
        ref={ref}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.12 }}
        style={{ top: props.y, left: props.x }}
        className="fixed z-50 w-56 overflow-hidden rounded-xl border border-void-600 bg-void-850/98 py-1.5 shadow-soft backdrop-blur"
      >
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => {
              item.onSelect();
              props.onClose();
            }}
            className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] transition ${
              item.danger
                ? "text-rose-500 hover:bg-rose-500/10"
                : "text-mist-200 hover:bg-void-700/60"
            }`}
          >
            <item.icon size={14} />
            {item.label}
          </button>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}
