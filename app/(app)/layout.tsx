"use client";

import { useState } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { NavRail } from "@/components/navigation/NavRail";
import { CommandPalette } from "@/components/command/CommandPalette";
import { GraphCommandsProvider, useGraphCommands } from "@/components/graph/GraphCommandsContext";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useRouter } from "next/navigation";

function AppShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { commands } = useGraphCommands();
  const router = useRouter();

  useKeyboardShortcuts([
    { key: "k", meta: true, handler: () => setPaletteOpen((v) => !v), allowInInputs: true },
    { key: "/", handler: () => setPaletteOpen(true) },
  ]);

  const noop = () => {
    router.push("/");
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {children}
      <NavRail onOpenPalette={() => setPaletteOpen(true)} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onCreateNode={commands?.createNode ?? noop}
        onCreateRabbitHole={commands?.createRabbitHole ?? (() => router.push("/holes?create=true"))}
        onJumpToNode={commands?.jumpToNode ?? (() => {})}
        onRandomNode={commands?.randomNode ?? (() => {})}
        onResetGraph={commands?.resetGraph ?? (() => {})}
        onToggleLabels={commands?.toggleLabels ?? (() => {})}
        onToggleMinimap={commands?.toggleMinimap ?? (() => {})}
        onShowShortcuts={() => window.dispatchEvent(new CustomEvent("rh:shortcuts"))}
      />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <GraphCommandsProvider>
        <AppShell>{children}</AppShell>
      </GraphCommandsProvider>
    </ToastProvider>
  );
}
