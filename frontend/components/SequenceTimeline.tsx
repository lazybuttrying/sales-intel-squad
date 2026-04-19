"use client";

import { gmailComposeUrl } from "@/lib/exports";

type Step = { day: number; subject: string; body: string };

type Props = {
  steps: Step[];
};

export function SequenceTimeline({ steps }: Props) {
  return (
    <ol className="relative space-y-3">
      <div aria-hidden="true" className="pointer-events-none absolute left-6 top-6 bottom-6 w-px bg-pink-200" />
      {steps.map((s, i) => (
        <li
          key={i}
          className="animate-fade-in relative flex gap-4 rounded-lg border border-pink-200 bg-white p-4 shadow-sm"
        >
          <div className="relative z-10 flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full border border-pink-300 bg-pink-50 text-pink-800">
            <span className="text-[10px] uppercase tracking-wider opacity-70">Day</span>
            <span className="text-sm font-bold leading-none">{s.day}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">{s.subject}</h3>
              <div className="flex gap-2">
                <a
                  href={gmailComposeUrl(s.subject, s.body)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-pink-300 bg-pink-50 px-2 py-0.5 text-xs font-semibold text-pink-800 hover:bg-pink-100"
                >
                  Open in Gmail
                </a>
                <CopyBtn subject={s.subject} body={s.body} />
              </div>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-neutral-700">
              {s.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function CopyBtn({ subject, body }: { subject: string; body: string }) {
  async function copy() {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="rounded border border-neutral-300 bg-white px-2 py-0.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
    >
      Copy
    </button>
  );
}
