"use client";

import { useEffect } from "react";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    target.isContentEditable ||
    tag === "SELECT"
  );
}

interface ShortcutOptions {
  key: string;
  meta?: boolean; // Cmd/Ctrl
  shift?: boolean;
  handler: (e: KeyboardEvent) => void;
  allowInInputs?: boolean;
}

export function useKeyboardShortcuts(shortcuts: ShortcutOptions[]) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      for (const s of shortcuts) {
        const metaMatches = s.meta ? e.metaKey || e.ctrlKey : !e.metaKey && !e.ctrlKey;
        const shiftMatches = s.shift ? e.shiftKey : !e.shiftKey;
        const keyMatches = e.key.toLowerCase() === s.key.toLowerCase();

        if (keyMatches && metaMatches && shiftMatches) {
          if (!s.allowInInputs && isTypingTarget(e.target)) continue;
          e.preventDefault();
          s.handler(e);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcuts]);
}
