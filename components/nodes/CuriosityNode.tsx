"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { Star, HelpCircle as UnresolvedIcon } from "lucide-react";
import { NODE_TYPE_CONFIG } from "@/lib/graph/nodeTypeConfig";
import type { NodeType } from "@/types/graph";

export interface CuriosityNodeData {
  title: string;
  type: NodeType;
  favourite: boolean;
  connectionCount: number;
  unresolvedQuestionCount: number;
  dimmed: boolean;
  isRoot: boolean;
}

function CuriosityNodeComponent({ data, selected }: NodeProps<CuriosityNodeData>) {
  const config = NODE_TYPE_CONFIG[data.type] ?? NODE_TYPE_CONFIG.concept;
  const Icon = config.icon;

  return (
    <div
      className="group relative"
      style={{ opacity: data.dimmed ? 0.22 : 1, transition: "opacity 0.35s ease" }}
    >
      <Handle type="target" position={Position.Left} className="!h-1.5 !w-1.5 !border-none !bg-void-500 opacity-0" />
      <Handle type="source" position={Position.Right} className="!h-1.5 !w-1.5 !border-none !bg-void-500 opacity-0" />

      <div
        className={`relative flex min-w-[168px] max-w-[240px] items-start gap-2.5 rounded-xl border px-3.5 py-3 backdrop-blur-sm transition-all duration-200 ${
          selected
            ? "scale-[1.03] border-ember-500/60 bg-void-800/95 shadow-glow"
            : "border-void-600/70 bg-void-850/85 hover:border-void-500 hover:bg-void-800/90"
        }`}
      >
        <div
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
          style={{
            backgroundColor: `${config.color}18`,
            color: config.color,
          }}
        >
          <Icon size={13} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate-none line-clamp-2 text-[13px] leading-snug text-mist-100">
            {data.title}
          </p>
          <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wide text-mist-400">
            <span>{config.label}</span>
            {data.connectionCount > 0 && (
              <span className="text-mist-400/70">· {data.connectionCount}</span>
            )}
          </div>
        </div>

        <div className="absolute -right-1.5 -top-1.5 flex gap-1">
          {data.favourite && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-void-900 text-ember-400">
              <Star size={9} fill="currentColor" />
            </span>
          )}
          {data.unresolvedQuestionCount > 0 && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-void-900 text-signal-400">
              <UnresolvedIcon size={9} />
            </span>
          )}
        </div>

        {data.isRoot && (
          <div className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-ember-400" />
        )}
      </div>
    </div>
  );
}

export const CuriosityNode = memo(CuriosityNodeComponent);
