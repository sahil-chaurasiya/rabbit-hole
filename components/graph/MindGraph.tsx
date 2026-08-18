"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Connection,
  type Node as RFNode,
  type Edge as RFEdge,
  type NodeMouseHandler,
  BackgroundVariant,
  Panel,
  ReactFlowProvider,
  useReactFlow,
} from "reactflow";
import "reactflow/dist/style.css";
import { Plus, Shuffle, SlidersHorizontal, Focus as FocusIcon, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/utils/apiFetch";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { CuriosityNode, type CuriosityNodeData } from "@/components/nodes/CuriosityNode";
import { CuriosityEdge, type CuriosityEdgeData } from "@/components/graph/CustomEdge";
import { Composer } from "@/components/graph/Composer";
import { ContextMenu } from "@/components/graph/ContextMenu";
import { NodePanel } from "@/components/panels/NodePanel";
import { useToast } from "@/components/ui/Toast";
import { NODE_TYPE_LIST } from "@/lib/graph/nodeTypeConfig";
import type { GraphNode, GraphEdge, NodeType } from "@/types/graph";

const nodeTypes = { curiosity: CuriosityNode };
const edgeTypes = { curiosity: CuriosityEdge };

interface MindGraphProps {
  rabbitHoleId?: string; // when set, scopes the graph to a single Rabbit Hole
  initialFavouritesOnly?: boolean;
  initialSelectedNodeId?: string;
  registerCommands?: (commands: {
    createNode: () => void;
    createRabbitHole: () => void;
    jumpToNode: (id: string) => void;
    randomNode: () => void;
    resetGraph: () => void;
    toggleLabels: () => void;
    toggleMinimap: () => void;
  }) => void;
}

function toRFNode(n: GraphNode, dimmed: boolean, isRoot: boolean): RFNode<CuriosityNodeData> {
  return {
    id: n.id,
    type: "curiosity",
    position: n.position,
    data: {
      title: n.title,
      type: n.type,
      favourite: n.favourite,
      connectionCount: n.connectionCount,
      unresolvedQuestionCount: n.unresolvedQuestionCount,
      dimmed,
      isRoot,
    },
  };
}

function toRFEdge(
  e: GraphEdge,
  dimmed: boolean,
  highlighted: boolean,
  showLabel: boolean
): RFEdge<CuriosityEdgeData> {
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    type: "curiosity",
    data: { label: e.label || e.relationship, dimmed, highlighted, showLabel },
  };
}

function GraphInner({
  rabbitHoleId,
  initialFavouritesOnly,
  initialSelectedNodeId,
  registerCommands,
}: MindGraphProps) {
  const [rawNodes, setRawNodes] = useState<GraphNode[]>([]);
  const [rawEdges, setRawEdges] = useState<GraphEdge[]>([]);
  const [nodes, setNodes, onNodesChange] = useNodesState<CuriosityNodeData>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CuriosityEdgeData>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialSelectedNodeId ?? null);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerContext, setComposerContext] = useState<{ parentId?: string; label?: string }>({});
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showMinimap, setShowMinimap] = useState(true);
  const [filterType, setFilterType] = useState<NodeType | "all">("all");
  const [favouritesOnly, setFavouritesOnly] = useState(!!initialFavouritesOnly);
  const [loading, setLoading] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const reactFlow = useReactFlow();
  const toast = useToast();
  const hasFitted = useRef(false);

  const loadGraph = useCallback(async () => {
    const params = new URLSearchParams();
    if (rabbitHoleId) params.set("rabbitHole", rabbitHoleId);
    if (filterType !== "all") params.set("type", filterType);
    if (favouritesOnly) params.set("favourites", "true");
    const data = await apiFetch<{ nodes: GraphNode[]; edges: GraphEdge[] }>(
      `/api/nodes?${params.toString()}`
    );
    setRawNodes(data.nodes);
    setRawEdges(data.edges);
    setLoading(false);
  }, [rabbitHoleId, filterType, favouritesOnly]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  // Derive React Flow nodes/edges whenever raw data or focus/dim state changes
  useEffect(() => {
    const connected = new Set<string>();
    if (focusNodeId) {
      connected.add(focusNodeId);
      for (const e of rawEdges) {
        if (e.source === focusNodeId) connected.add(e.target);
        if (e.target === focusNodeId) connected.add(e.source);
      }
    } else if (selectedNodeId) {
      connected.add(selectedNodeId);
      for (const e of rawEdges) {
        if (e.source === selectedNodeId) connected.add(e.target);
        if (e.target === selectedNodeId) connected.add(e.source);
      }
    }

    const activeFocus = focusNodeId ?? selectedNodeId;
    const rootId = rawNodes.length > 0 ? rawNodes[0].id : null;

    setNodes(
      rawNodes
        .filter((n) => !focusNodeId || connected.has(n.id))
        .map((n) =>
          toRFNode(n, !!activeFocus && !connected.has(n.id), n.id === rootId && !rabbitHoleId)
        )
    );
    setEdges(
      rawEdges
        .filter((e) => !focusNodeId || (connected.has(e.source) && connected.has(e.target)))
        .map((e) =>
          toRFEdge(
            e,
            !!activeFocus && !(connected.has(e.source) && connected.has(e.target)),
            !!activeFocus && (e.source === activeFocus || e.target === activeFocus),
            showLabels
          )
        )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawNodes, rawEdges, selectedNodeId, focusNodeId, showLabels, rabbitHoleId]);

  useEffect(() => {
    if (!loading && !hasFitted.current && nodes.length > 0) {
      hasFitted.current = true;
      if (initialSelectedNodeId) {
        const target = rawNodes.find((n) => n.id === initialSelectedNodeId);
        if (target) {
          setTimeout(
            () => reactFlow.setCenter(target.position.x + 100, target.position.y, { zoom: 1.1, duration: 600 }),
            50
          );
          return;
        }
      }
      setTimeout(() => reactFlow.fitView({ padding: 0.3, duration: 600 }), 50);
    }
  }, [loading, nodes.length, reactFlow, initialSelectedNodeId, rawNodes]);

  const savePosition = useDebouncedCallback(async (id: string, x: number, y: number) => {
    try {
      await apiFetch(`/api/nodes/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ position: { x, y } }),
      });
    } catch {
      // Position persistence failing silently is acceptable; local state
      // still reflects the drag, and it will attempt again on next drag.
    }
  }, 500);

  const handleNodesChange = useCallback(
    (changes: Parameters<typeof onNodesChange>[0]) => {
      onNodesChange(changes);
      for (const change of changes) {
        if (change.type === "position" && change.dragging === false && change.position) {
          savePosition(change.id, change.position.x, change.position.y);
        }
      }
    },
    [onNodesChange, savePosition]
  );

  const onConnect = useCallback(
    async (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      try {
        const { edge } = await apiFetch<{ edge: GraphEdge }>("/api/edges", {
          method: "POST",
          body: JSON.stringify({
            source: connection.source,
            target: connection.target,
            relationship: "related to",
            rabbitHoleId,
          }),
        });
        setRawEdges((prev) => [...prev, edge]);
        toast.push("Connection created", "success");
      } catch (err) {
        toast.push(err instanceof ApiError ? err.message : "Failed to connect", "error");
      }
    },
    [rabbitHoleId, toast]
  );

  const onNodeClick: NodeMouseHandler = useCallback((_, node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_, node) => {
      setFocusNodeId((prev) => (prev === node.id ? null : node.id));
      reactFlow.setCenter(node.position.x + 100, node.position.y, { zoom: 1.1, duration: 500 });
    },
    [reactFlow]
  );

  const onNodeContextMenu: NodeMouseHandler = useCallback((event, node) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
  }, []);

  const createNode = useCallback(
    async (title: string, type: NodeType, parentId?: string) => {
      try {
        const { node } = await apiFetch<{ node: { _id: string } }>("/api/nodes", {
          method: "POST",
          body: JSON.stringify({
            title,
            type,
            parentId,
            rabbitHoleId,
          }),
        });
        await loadGraph();
        setComposerOpen(false);
        toast.push("Node created", "success");
        setTimeout(() => setSelectedNodeId(node._id), 200);
      } catch (err) {
        toast.push(err instanceof ApiError ? err.message : "Failed to create node", "error");
      }
    },
    [rabbitHoleId, loadGraph, toast]
  );

  const jumpToNode = useCallback(
    (id: string) => {
      const target = rawNodes.find((n) => n.id === id);
      if (target) {
        reactFlow.setCenter(target.position.x + 100, target.position.y, { zoom: 1.2, duration: 650 });
      }
      setSelectedNodeId(id);
    },
    [rawNodes, reactFlow]
  );

  const randomNode = useCallback(async () => {
    try {
      const data = await apiFetch<{ node: GraphNode }>("/api/visits?mode=random");
      await loadGraph();
      setTimeout(() => jumpToNode(data.node.id), 150);
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "No nodes to explore yet", "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadGraph, jumpToNode]);

  const resetGraph = useCallback(() => {
    setFocusNodeId(null);
    setSelectedNodeId(null);
    reactFlow.fitView({ padding: 0.3, duration: 500 });
  }, [reactFlow]);

  useEffect(() => {
    registerCommands?.({
      createNode: () => {
        setComposerContext({});
        setComposerOpen(true);
      },
      createRabbitHole: () => {
        window.location.href = "/holes?create=true";
      },
      jumpToNode,
      randomNode,
      resetGraph,
      toggleLabels: () => setShowLabels((v) => !v),
      toggleMinimap: () => setShowMinimap((v) => !v),
    });
  }, [registerCommands, jumpToNode, randomNode, resetGraph]);

  useKeyboardShortcuts([
    { key: "n", handler: () => { setComposerContext({}); setComposerOpen(true); } },
    { key: "Escape", handler: () => { setFocusNodeId(null); setSelectedNodeId(null); setComposerOpen(false); } },
    { key: "f", handler: () => { if (selectedNodeId) setFocusNodeId((p) => (p ? null : selectedNodeId)); } },
    { key: "f", shift: true, handler: () => reactFlow.fitView({ padding: 0.3, duration: 500 }) },
    { key: "?", handler: () => setShortcutsOpen(true) },
  ]);

  useEffect(() => {
    function onShortcutEvent() {
      setShortcutsOpen(true);
    }
    window.addEventListener("rh:shortcuts", onShortcutEvent);
    return () => window.removeEventListener("rh:shortcuts", onShortcutEvent);
  }, []);

  const contextNode = contextMenu ? rawNodes.find((n) => n.id === contextMenu.nodeId) : null;

  return (
    <div className="relative h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onNodeContextMenu={onNodeContextMenu}
        onPaneClick={() => setSelectedNodeId(null)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        minZoom={0.15}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        className="bg-atmosphere bg-grid"
      >
        <Background variant={BackgroundVariant.Dots} gap={42} size={1} color="#1c212c" />
        <Controls showInteractive={false} position="bottom-right" />
        {showMinimap && (
          <MiniMap
            position="bottom-left"
            pannable
            zoomable
            maskColor="rgba(8,9,11,0.75)"
            style={{
              backgroundColor: "#0c0e11",
              border: "1px solid #1c212c",
              borderRadius: 12,
            }}
            nodeColor={() => "#333d4d"}
          />
        )}

        <Panel position="top-right" className="flex items-center gap-2">
          <FilterBar
            filterType={filterType}
            onFilterType={setFilterType}
            favouritesOnly={favouritesOnly}
            onFavouritesOnly={setFavouritesOnly}
          />
        </Panel>

        {focusNodeId && (
          <Panel position="top-center">
            <button
              onClick={() => setFocusNodeId(null)}
              className="flex items-center gap-1.5 rounded-full border border-ember-500/30 bg-void-850/90 px-3.5 py-1.5 text-[12px] text-ember-400 shadow-soft backdrop-blur"
            >
              <FocusIcon size={12} /> Focused &middot; click to exit
              <X size={12} />
            </button>
          </Panel>
        )}
      </ReactFlow>

      {/* Floating action button */}
      <button
        onClick={() => { setComposerContext({}); setComposerOpen(true); }}
        aria-label="Create node"
        className="fixed bottom-24 right-6 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-void-600 bg-void-800/90 text-mist-100 shadow-soft backdrop-blur transition hover:border-ember-500/50 hover:bg-void-700 md:bottom-8"
      >
        <Plus size={18} />
      </button>
      <button
        onClick={randomNode}
        aria-label="Take me somewhere"
        title="Take me somewhere"
        className="fixed bottom-24 right-20 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-void-600 bg-void-800/90 text-mist-100 shadow-soft backdrop-blur transition hover:border-signal-500/50 hover:bg-void-700 md:bottom-8"
      >
        <Shuffle size={16} />
      </button>

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="font-mono text-xs uppercase tracking-widest text-mist-500">Loading the mind...</p>
        </div>
      )}

      {!loading && rawNodes.length === 0 && (
        <EmptyState onCreate={() => { setComposerContext({}); setComposerOpen(true); }} />
      )}

      <Composer
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreate={(title, type) => createNode(title, type, composerContext.parentId)}
        contextLabel={composerContext.label}
      />

      {contextMenu && contextNode && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          favourite={contextNode.favourite}
          onClose={() => setContextMenu(null)}
          onOpen={() => setSelectedNodeId(contextNode.id)}
          onFocus={() => setFocusNodeId(contextNode.id)}
          onCreateConnected={() => {
            setComposerContext({ parentId: contextNode.id, label: `Connected from "${contextNode.title}"` });
            setComposerOpen(true);
          }}
          onConnectExisting={() => {
            toast.push("Drag from the node's edge handle to connect it to another node", "info");
          }}
          onAddQuestion={() => setSelectedNodeId(contextNode.id)}
          onAddSource={() => setSelectedNodeId(contextNode.id)}
          onAddDiscovery={() => setSelectedNodeId(contextNode.id)}
          onToggleFavourite={async () => {
            await apiFetch(`/api/nodes/${contextNode.id}`, {
              method: "PATCH",
              body: JSON.stringify({ favourite: !contextNode.favourite }),
            });
            loadGraph();
          }}
          onChangeType={() => setSelectedNodeId(contextNode.id)}
          onDelete={() => setSelectedNodeId(contextNode.id)}
        />
      )}

      <NodePanel
        nodeId={selectedNodeId}
        onClose={() => setSelectedNodeId(null)}
        onNodeUpdated={loadGraph}
        onNodeDeleted={(id) => {
          setSelectedNodeId(null);
          setRawNodes((prev) => prev.filter((n) => n.id !== id));
          setRawEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
        }}
        onNavigate={jumpToNode}
      />

      {shortcutsOpen && <ShortcutGuide onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}

function FilterBar({
  filterType,
  onFilterType,
  favouritesOnly,
  onFavouritesOnly,
}: {
  filterType: NodeType | "all";
  onFilterType: (t: NodeType | "all") => void;
  favouritesOnly: boolean;
  onFavouritesOnly: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-full border border-void-600 bg-void-850/90 px-3 py-1.5 text-[12px] text-mist-300 shadow-soft backdrop-blur hover:border-void-500"
      >
        <SlidersHorizontal size={12} />
        Filter
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-void-600 bg-void-850/97 p-2 shadow-soft backdrop-blur">
          <button
            onClick={() => onFavouritesOnly(!favouritesOnly)}
            className={`mb-1 flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12.5px] ${
              favouritesOnly ? "bg-ember-500/10 text-ember-400" : "text-mist-300 hover:bg-void-700/50"
            }`}
          >
            Favourites only
          </button>
          <div className="my-1 h-px bg-void-700" />
          <button
            onClick={() => onFilterType("all")}
            className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] ${
              filterType === "all" ? "bg-ember-500/10 text-ember-400" : "text-mist-300 hover:bg-void-700/50"
            }`}
          >
            All types
          </button>
          {NODE_TYPE_LIST.map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => onFilterType(key)}
              className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] ${
                filterType === key ? "bg-ember-500/10 text-ember-400" : "text-mist-300 hover:bg-void-700/50"
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">Rabbit Hole</p>
      <h2 className="max-w-md font-serif text-2xl text-mist-100">
        Every rabbit hole starts with a question.
      </h2>
      <button
        onClick={onCreate}
        className="pointer-events-auto mt-6 flex items-center gap-2 rounded-full border border-void-600 bg-void-800/90 px-5 py-2.5 text-sm text-mist-100 shadow-soft transition hover:border-ember-500/40"
      >
        <Plus size={15} /> What are you curious about?
      </button>
    </div>
  );
}

function ShortcutGuide({ onClose }: { onClose: () => void }) {
  const shortcuts: [string, string][] = [
    ["Cmd/Ctrl + K", "Command palette"],
    ["N", "Create node"],
    ["F", "Focus selected node"],
    ["Shift + F", "Fit graph"],
    ["/", "Search"],
    ["Escape", "Close panel / exit focus"],
    ["?", "This guide"],
  ];
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-void-950/70 backdrop-blur-sm" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-void-600 bg-void-850/97 p-5 shadow-soft"
      >
        <h3 className="mb-3 font-serif text-lg text-mist-100">Keyboard shortcuts</h3>
        <div className="space-y-2">
          {shortcuts.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between text-[13px]">
              <span className="text-mist-300">{label}</span>
              <kbd className="rounded border border-void-600 px-2 py-0.5 font-mono text-[11px] text-mist-400">{key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MindGraph(props: MindGraphProps) {
  return (
    <ReactFlowProvider>
      <GraphInner {...props} />
    </ReactFlowProvider>
  );
}
