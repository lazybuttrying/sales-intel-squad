"use client";

import { useEffect, useId, useState } from "react";

const STORAGE_KEY = "sis.tone_samples";

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function ToneStudio({ value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const textareaId = useId();
  const panelId = useId();

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (stored && !value) {
      onChange(stored);
      setOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (value) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  }, [value]);

  const sampleCount = value
    .split(/\n\s*---\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  return (
    <div className="rounded-lg border border-neutral-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-neutral-50"
      >
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="text-base">
            🎨
          </span>
          <div>
            <div className="text-sm font-medium text-neutral-900">
              Write in my voice
              <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-normal text-neutral-600">
                optional
              </span>
            </div>
            <div className="text-sm text-neutral-600">
              {sampleCount > 0
                ? `${sampleCount} sample${sampleCount === 1 ? "" : "s"} saved — the AI will match your tone.`
                : "Paste 1–3 of your past emails. The AI will match your phrasing."}
            </div>
          </div>
        </div>
        <span aria-hidden="true" className="text-neutral-500">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div id={panelId} className="border-t border-neutral-200 px-4 pb-4 pt-3">
          <label htmlFor={textareaId} className="sr-only">
            Your past emails
          </label>
          <textarea
            id={textareaId}
            placeholder={
              "Paste up to 3 of your past emails.\nSeparate them with a line containing only '---'.\n\nExample:\n\nHey Jane,\n\nNoticed your post on X...\n\n---\n\nHi Mark,\n\nQuick thought on Y..."
            }
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            rows={8}
            className="w-full resize-y rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm leading-relaxed text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
            <span>Stored in your browser only. Not sent anywhere until you run Generate.</span>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="text-neutral-700 underline-offset-4 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function parseToneSamples(text: string): string[] {
  return text
    .split(/\n\s*---\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}
