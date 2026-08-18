"use client";

import { useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MindGraph } from "@/components/graph/MindGraph";
import { useGraphCommands, type GraphCommands } from "@/components/graph/GraphCommandsContext";

function MindPageInner() {
  const { setCommands } = useGraphCommands();
  const searchParams = useSearchParams();
  const favouritesOnly = searchParams.get("favourites") === "true";
  const initialSelectedNodeId = searchParams.get("node") || undefined;

  const registerCommands = useCallback(
    (commands: GraphCommands) => setCommands(commands),
    [setCommands]
  );

  return (
    <main className="h-screen w-screen">
      <MindGraph
        initialFavouritesOnly={favouritesOnly}
        initialSelectedNodeId={initialSelectedNodeId}
        registerCommands={registerCommands}
      />
    </main>
  );
}

export default function MindPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-atmosphere" />}>
      <MindPageInner />
    </Suspense>
  );
}
