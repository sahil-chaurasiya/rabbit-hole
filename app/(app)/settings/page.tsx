"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Upload, AlertTriangle } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/utils/apiFetch";
import { useToast } from "@/components/ui/Toast";
import { NODE_TYPE_LIST } from "@/lib/graph/nodeTypeConfig";

interface Settings {
  theme: "dark" | "light" | "system";
  defaultNodeType: string;
  animationLevel: "full" | "reduced" | "minimal";
  showMinimap: boolean;
  showRelationshipLabels: boolean;
  defaultLayout: "freeform" | "force" | "hierarchical" | "radial";
  reducedEffects: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [confirmImport, setConfirmImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    apiFetch<{ settings: Settings }>("/api/settings").then((d) => setSettings(d.settings));
  }, []);

  async function update(fields: Partial<Settings>) {
    if (!settings) return;
    setSettings({ ...settings, ...fields });
    try {
      await apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify(fields) });
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Failed to save settings", "error");
    }
  }

  async function handleExport() {
    const res = await fetch("/api/export");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rabbit-hole-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.push("Export ready", "success");
  }

  async function handleImport() {
    if (!importFile) return;
    try {
      const text = await importFile.text();
      const backup = JSON.parse(text);
      const result = await apiFetch<{ imported: Record<string, number> }>("/api/import", {
        method: "POST",
        body: JSON.stringify({ backup, confirm: true, mode: "replace" }),
      });
      toast.push(
        `Imported ${result.imported.nodes} nodes, ${result.imported.rabbitHoles} Rabbit Holes`,
        "success"
      );
      setImportFile(null);
      setConfirmImport(false);
    } catch (err) {
      toast.push(err instanceof ApiError ? err.message : "Import failed — check the file format", "error");
    }
  }

  if (!settings) {
    return <div className="flex h-screen items-center justify-center bg-atmosphere text-mist-400">Loading...</div>;
  }

  return (
    <main className="h-screen w-screen overflow-y-auto bg-atmosphere bg-grid px-6 py-16 md:pl-28">
      <div className="mx-auto max-w-xl">
        <h1 className="mb-10 font-serif text-3xl text-mist-100">Settings</h1>

        <SettingsSection title="Appearance">
          <Row label="Theme">
            <SegmentedControl
              value={settings.theme}
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
                { value: "system", label: "System" },
              ]}
              onChange={(v) => update({ theme: v as Settings["theme"] })}
            />
          </Row>
          <Row label="Animation level">
            <SegmentedControl
              value={settings.animationLevel}
              options={[
                { value: "full", label: "Full" },
                { value: "reduced", label: "Reduced" },
                { value: "minimal", label: "Minimal" },
              ]}
              onChange={(v) => update({ animationLevel: v as Settings["animationLevel"] })}
            />
          </Row>
          <Row label="Reduced visual effects">
            <Toggle checked={settings.reducedEffects} onChange={(v) => update({ reducedEffects: v })} />
          </Row>
        </SettingsSection>

        <SettingsSection title="Graph behaviour">
          <Row label="Default node type">
            <select
              value={settings.defaultNodeType}
              onChange={(e) => update({ defaultNodeType: e.target.value })}
              className="rounded-lg border border-void-600 bg-void-850 px-2.5 py-1.5 text-[13px] text-mist-200 outline-none"
            >
              {NODE_TYPE_LIST.map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Default layout">
            <SegmentedControl
              value={settings.defaultLayout}
              options={[
                { value: "freeform", label: "Freeform" },
                { value: "force", label: "Force" },
                { value: "hierarchical", label: "Hierarchical" },
                { value: "radial", label: "Radial" },
              ]}
              onChange={(v) => update({ defaultLayout: v as Settings["defaultLayout"] })}
            />
          </Row>
          <Row label="Show minimap">
            <Toggle checked={settings.showMinimap} onChange={(v) => update({ showMinimap: v })} />
          </Row>
          <Row label="Show relationship labels">
            <Toggle checked={settings.showRelationshipLabels} onChange={(v) => update({ showRelationshipLabels: v })} />
          </Row>
        </SettingsSection>

        <SettingsSection title="Data">
          <Row label="Export all data as JSON">
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-lg border border-void-600 px-3 py-1.5 text-[12.5px] text-mist-200 hover:bg-void-700/50"
            >
              <Download size={13} /> Export
            </button>
          </Row>
          <Row label="Restore from backup">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-void-600 px-3 py-1.5 text-[12.5px] text-mist-200 hover:bg-void-700/50"
              >
                <Upload size={13} /> {importFile ? importFile.name : "Choose file"}
              </button>
            </div>
          </Row>
          {importFile && !confirmImport && (
            <button
              onClick={() => setConfirmImport(true)}
              className="mt-1 rounded-lg bg-signal-500/15 px-3 py-1.5 text-[12.5px] text-signal-400 hover:bg-signal-500/25"
            >
              Restore this backup
            </button>
          )}
          {confirmImport && (
            <div className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3">
              <p className="flex items-start gap-2 text-[12.5px] text-mist-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-500" />
                This will replace all current data with the contents of the backup. This cannot be undone.
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={handleImport}
                  className="rounded-md bg-rose-500/20 px-3 py-1.5 text-[12px] text-rose-400 hover:bg-rose-500/30"
                >
                  Confirm restore
                </button>
                <button
                  onClick={() => setConfirmImport(false)}
                  className="rounded-md px-3 py-1.5 text-[12px] text-mist-400 hover:bg-void-700/50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </SettingsSection>
      </div>
    </main>
  );
}

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-10">
      <h2 className="mb-3 font-mono text-[11px] uppercase tracking-widest text-mist-400">{title}</h2>
      <div className="divide-y divide-void-700 rounded-2xl border border-void-700 bg-void-850/30">{children}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <span className="text-[13px] text-mist-300">{label}</span>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition ${checked ? "bg-ember-500/60" : "bg-void-600"}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-mist-100 transition-transform ${
          checked ? "translate-x-4" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function SegmentedControl({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-0.5 rounded-lg border border-void-600 bg-void-900 p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`rounded-md px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wide transition ${
            value === opt.value ? "bg-ember-500/15 text-ember-400" : "text-mist-400 hover:text-mist-200"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
