"use client";

import { useEffect, useState } from "react";

import { useAuthHeaders } from "@/lib/identity";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Props = {
  to?: string;
  subject: string;
  body: string;
  leadUrl?: string;
  label?: string;
};

type Status =
  | { state: "loading" }
  | { state: "not-configured"; reason: string }
  | { state: "not-connected" }
  | { state: "ready"; googleEmail?: string }
  | { state: "sending" }
  | { state: "sent"; trackingId: string }
  | { state: "error"; message: string };

export function GmailSendButton({ to, subject, body, leadUrl, label = "Send via Gmail" }: Props) {
  const getAuthHeaders = useAuthHeaders();
  const [recipient, setRecipient] = useState(to ?? "");
  const [status, setStatus] = useState<Status>({ state: "loading" });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const headers = await getAuthHeaders();
        const resp = await fetch(`${API_BASE}/gmail/status`, { headers });
        const data = (await resp.json()) as {
          connected: boolean;
          google_email?: string;
          reason?: string;
        };
        if (cancelled) return;
        if (!data.connected && data.reason?.includes("not configured")) {
          setStatus({ state: "not-configured", reason: data.reason });
          return;
        }
        setStatus(
          data.connected
            ? { state: "ready", googleEmail: data.google_email }
            : { state: "not-connected" },
        );
      } catch (err) {
        if (!cancelled) {
          setStatus({
            state: "error",
            message: err instanceof Error ? err.message : "Failed to check Gmail status",
          });
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [getAuthHeaders]);

  function connect() {
    window.open(`${API_BASE}/gmail/oauth/start`, "_blank");
  }

  async function send() {
    if (!recipient) return;
    setStatus({ state: "sending" });
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch(`${API_BASE}/gmail/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ to: recipient, subject, body, lead_url: leadUrl }),
      });
      if (!resp.ok) {
        const detail = await resp.json().catch(() => ({}));
        throw new Error((detail as { detail?: string }).detail ?? `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { tracking_id: string };
      setStatus({ state: "sent", trackingId: data.tracking_id });
    } catch (err) {
      setStatus({
        state: "error",
        message: err instanceof Error ? err.message : "Send failed",
      });
    }
  }

  if (status.state === "loading") {
    return <span className="text-xs text-neutral-500">Checking Gmail…</span>;
  }

  if (status.state === "not-configured") {
    return (
      <span
        className="rounded border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs text-neutral-500"
        title={status.reason}
      >
        Gmail send disabled — set GOOGLE_CLIENT_ID
      </span>
    );
  }

  if (status.state === "not-connected") {
    return (
      <button
        type="button"
        onClick={connect}
        className="rounded border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900 hover:bg-blue-100"
      >
        Connect Gmail
      </button>
    );
  }

  if (status.state === "sent") {
    return (
      <span className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900">
        ✓ Sent · tracking {status.trackingId.slice(0, 6)}…
      </span>
    );
  }

  const sending = status.state === "sending";
  const errorMsg = status.state === "error" ? status.message : null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        type="email"
        required
        placeholder={status.state === "ready" && status.googleEmail
          ? `from ${status.googleEmail} → recipient@…`
          : "recipient@…"}
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
        disabled={sending}
        className="w-48 rounded border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
      />
      <button
        type="button"
        onClick={send}
        disabled={sending || !recipient}
        className="rounded border border-neutral-900 bg-neutral-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
      >
        {sending ? "Sending…" : label}
      </button>
      {errorMsg && (
        <span className="text-xs text-red-600" role="alert">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
