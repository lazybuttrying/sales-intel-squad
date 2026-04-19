"use client";

import { useId, useState } from "react";

import { GmailSendButton } from "@/components/GmailSendButton";
import { gmailComposeUrl } from "@/lib/exports";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";
const MAILHOG_URL = process.env.NEXT_PUBLIC_MAILHOG_URL ?? "http://localhost:8025";

type Props = {
  email: { subject: string; subject_alt?: string; body: string };
  sourceUrl?: string;
};

type SendStatus =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "sent"; to: string }
  | { state: "error"; message: string };

export function EmailPreview({ email, sourceUrl }: Props) {
  const hasAlt = Boolean(email.subject_alt && email.subject_alt !== email.subject);
  const [choice, setChoice] = useState<"A" | "B">("A");
  const [copied, setCopied] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [status, setStatus] = useState<SendStatus>({ state: "idle" });
  const recipientId = useId();

  const activeSubject = choice === "A" ? email.subject : email.subject_alt!;
  const fullBody = sourceUrl ? `${email.body}\n\n—\nLead: ${sourceUrl}` : email.body;

  async function copy() {
    await navigator.clipboard.writeText(`Subject: ${activeSubject}\n\n${fullBody}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!recipient) return;
    setStatus({ state: "sending" });
    try {
      const resp = await fetch(`${API_BASE}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipient,
          subject: activeSubject,
          body: fullBody,
        }),
      });
      if (!resp.ok) {
        const detail = await resp.json().catch(() => ({}));
        throw new Error(detail.detail ?? `HTTP ${resp.status}`);
      }
      setStatus({ state: "sent", to: recipient });
    } catch (err) {
      setStatus({
        state: "error",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return (
    <article className="animate-fade-in overflow-hidden rounded-lg border border-amber-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-amber-50/50 px-4 py-2.5 text-sm">
        <div className="flex items-center gap-2 text-neutral-700">
          <span aria-hidden="true">✉️</span>
          <span className="font-semibold text-neutral-900">Ready to send</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GmailSendButton
            subject={activeSubject}
            body={fullBody}
            leadUrl={sourceUrl}
          />
          <a
            href={gmailComposeUrl(activeSubject, fullBody)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200"
          >
            Open in Gmail
          </a>
          <button
            type="button"
            onClick={copy}
            aria-live="polite"
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            {copied ? "✓ Copied" : "Copy email"}
          </button>
        </div>
      </header>

      {hasAlt && (
        <div className="border-b border-neutral-200 bg-neutral-50/60 px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
              Pick a subject line
            </div>
            <div className="text-xs text-neutral-500">Two angles to A/B test</div>
          </div>
          <div role="radiogroup" aria-label="Subject line" className="grid gap-2 sm:grid-cols-2">
            <SubjectOption
              label="A · Direct"
              value={email.subject}
              active={choice === "A"}
              onClick={() => setChoice("A")}
            />
            <SubjectOption
              label="B · Question"
              value={email.subject_alt!}
              active={choice === "B"}
              onClick={() => setChoice("B")}
            />
          </div>
        </div>
      )}

      <div className="p-5">
        <div className="mb-4 border-b border-neutral-200 pb-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
            Subject
          </div>
          <div className="mt-1 text-base font-semibold text-neutral-900">
            {activeSubject}
          </div>
        </div>
        <div className="whitespace-pre-wrap text-base leading-relaxed text-neutral-800">
          {email.body}
        </div>
      </div>

      <form onSubmit={send} className="border-t border-neutral-200 bg-neutral-50/50 p-4">
        <label htmlFor={recipientId} className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
          Send it (test inbox)
        </label>
        <p className="mt-0.5 mb-2 text-xs text-neutral-600">
          Sends to a local test inbox. View the result at{" "}
          <a
            href={MAILHOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline-offset-2 hover:underline"
          >
            MailHog ↗
          </a>
          . No real email goes out.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={recipientId}
            type="email"
            required
            autoComplete="email"
            placeholder="anyone@test.local"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            disabled={status.state === "sending"}
            className="flex-1 rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={status.state === "sending" || !recipient}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
          >
            {status.state === "sending" ? "Sending…" : "Send to test inbox"}
          </button>
        </div>
        {status.state === "sent" && (
          <div
            role="status"
            className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-900"
          >
            ✓ Sent to {status.to}.{" "}
            <a
              href={MAILHOG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline-offset-2 hover:underline"
            >
              Open MailHog to view →
            </a>
          </div>
        )}
        {status.state === "error" && (
          <div
            role="alert"
            className="mt-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-900"
          >
            Couldn't send: {status.message}
          </div>
        )}
      </form>
    </article>
  );
}

function SubjectOption({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`rounded-md border px-3 py-2 text-left transition ${
        active
          ? "border-amber-500 bg-amber-50 text-neutral-900"
          : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-900"
      }`}
    >
      <div className="text-xs font-semibold uppercase tracking-wider">
        <span className={active ? "text-amber-800" : "text-neutral-600"}>{label}</span>
        {active && <span className="ml-2 text-amber-700">✓ selected</span>}
      </div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </button>
  );
}
