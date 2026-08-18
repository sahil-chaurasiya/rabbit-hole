"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/utils/apiFetch";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const next = searchParams.get("next") || "/";
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-grid relative flex h-full w-full items-center justify-center overflow-hidden bg-atmosphere">
      <div className="pointer-events-none absolute inset-0">
        {[...Array(24)].map((_, i) => (
          <div
            key={i}
            className="absolute h-px w-px rounded-full bg-mist-300/40"
            style={{
              top: `${(i * 37) % 100}%`,
              left: `${(i * 53) % 100}%`,
              boxShadow: "0 0 6px 1px rgba(199,204,214,0.25)",
            }}
          />
        ))}
      </div>

      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-sm px-6"
      >
        <div className="mb-10 text-center">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-mist-400">
            Rabbit Hole
          </p>
          <h1 className="font-serif text-2xl text-mist-100">
            Every rabbit hole starts with a question.
          </h1>
        </div>

        <div className="space-y-3">
          <input
            type="email"
            required
            autoFocus
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-void-600 bg-void-850/80 px-4 py-3 text-sm text-mist-100 outline-none placeholder:text-mist-400/60 focus:border-ember-500/50 focus:ring-1 focus:ring-ember-500/30"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-void-600 bg-void-850/80 px-4 py-3 text-sm text-mist-100 outline-none placeholder:text-mist-400/60 focus:border-ember-500/50 focus:ring-1 focus:ring-ember-500/30"
          />
        </div>

        {error && <p className="mt-3 text-sm text-rose-500">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-void-600 bg-void-800 px-4 py-3 text-sm text-mist-100 transition hover:border-ember-500/40 hover:bg-void-700 disabled:opacity-50"
        >
          {loading ? "Entering..." : "Enter"}
          {!loading && <ArrowRight size={15} />}
        </button>
      </motion.form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-full w-full bg-atmosphere" />}>
      <LoginForm />
    </Suspense>
  );
}
