"use client";

import { useEffect, useState } from "react";

import { readJSON, removeKey, writeJSON } from "@/lib/storage";

export type Run = {
  id: string;
  createdAt: number;
  durationMs: number | null;
  sourceUrl: string;
  mode: "live" | "demo";
  sender: { name: string; company: string; offer: string };
  toneSampleCount: number;
  companyContext: string;
  personaContext: string;
  email: { subject: string; subject_alt?: string; body: string } | null;
  sequence: Array<{ day: number; subject: string; body: string }>;
  steps: Array<Record<string, unknown>>;
};

const STORAGE_KEY = "sales-intel/run-history";
const MAX_RUNS = 50;
const EVENT_NAME = "sales-intel-runs-updated";

function isBrowser() {
  return typeof window !== "undefined";
}

export function loadRuns(): Run[] {
  const raw = readJSON<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((r): r is Run => !!r && typeof (r as Run).id === "string");
}

function broadcast() {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function saveRun(input: Omit<Run, "id" | "createdAt">): Run {
  const run: Run = { ...input, id: generateId(), createdAt: Date.now() };
  const next = [run, ...loadRuns()].slice(0, MAX_RUNS);
  writeJSON(STORAGE_KEY, next);
  broadcast();
  return run;
}

export function clearRuns(): void {
  removeKey(STORAGE_KEY);
  broadcast();
}

function generateId(): string {
  if (isBrowser() && typeof window.crypto?.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useRuns(): Run[] {
  const [runs, setRuns] = useState<Run[]>([]);

  useEffect(() => {
    setRuns(loadRuns());

    function refresh() {
      setRuns(loadRuns());
    }
    function handleStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) refresh();
    }

    window.addEventListener(EVENT_NAME, refresh);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, refresh);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return runs;
}
