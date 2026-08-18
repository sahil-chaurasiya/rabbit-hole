"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export interface GraphCommands {
  createNode: () => void;
  createRabbitHole: () => void;
  jumpToNode: (id: string) => void;
  randomNode: () => void;
  resetGraph: () => void;
  toggleLabels: () => void;
  toggleMinimap: () => void;
}

interface GraphCommandsContextValue {
  commands: GraphCommands | null;
  setCommands: (commands: GraphCommands | null) => void;
}

const GraphCommandsContext = createContext<GraphCommandsContextValue | null>(null);

export function GraphCommandsProvider({ children }: { children: ReactNode }) {
  const [commands, setCommands] = useState<GraphCommands | null>(null);
  return (
    <GraphCommandsContext.Provider value={{ commands, setCommands }}>
      {children}
    </GraphCommandsContext.Provider>
  );
}

export function useGraphCommands() {
  const ctx = useContext(GraphCommandsContext);
  if (!ctx) throw new Error("useGraphCommands must be used within GraphCommandsProvider");
  return ctx;
}
