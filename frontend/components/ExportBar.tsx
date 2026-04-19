"use client";

import { useState } from "react";

import { buildCrmPayload } from "@/lib/exports";

type Props = {
  sourceUrl: string;
  company: string;
  persona: string;
  email: { subject: string; subject_alt?: string; body: string };
  sequence: Array<{ day: number; subject: string; body: string }>;
};

export function ExportBar(props: Props) {
  const [copied, setCopied] = useState(false);

  async function copyJson() {
    const payload = buildCrmPayload(props);
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function downloadJson() {
    const payload = buildCrmPayload(props);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lead-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-neutral-900">Export to your CRM</div>
          <p className="text-sm text-neutral-600">
            Get a clean JSON file ready to paste into HubSpot, Salesforce, or any tool that
            accepts structured data.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={copyJson}
            aria-live="polite"
            className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            {copied ? "✓ Copied" : "Copy as JSON"}
          </button>
          <button
            type="button"
            onClick={downloadJson}
            className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Download .json
          </button>
        </div>
      </div>
    </div>
  );
}
