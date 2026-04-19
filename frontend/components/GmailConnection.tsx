"use client";

import { useEffect, useState } from "react";

import { useAuthHeaders } from "@/lib/identity";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Status =
  | { state: "loading" }
  | { state: "not-signed-in" }
  | { state: "not-connected" }
  | { state: "connected"; googleEmail?: string }
  | { state: "error"; message: string };

export function GmailConnection() {
  const getAuthHeaders = useAuthHeaders();
  const [status, setStatus] = useState<Status>({ state: "loading" });

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const headers = await getAuthHeaders();
        if (!Object.keys(headers).length) {
          if (!cancelled) setStatus({ state: "not-signed-in" });
          return;
        }
        const resp = await fetch(`${API_BASE}/gmail/status`, { headers });
        const data = (await resp.json()) as { connected: boolean; google_email?: string };
        if (cancelled) return;
        setStatus(
          data.connected
            ? { state: "connected", googleEmail: data.google_email }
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
    check();
    // Re-check when the OAuth popup returns (coarse — window focus)
    function onFocus() {
      check();
    }
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, [getAuthHeaders]);

  function connect() {
    window.open(`${API_BASE}/gmail/oauth/start`, "_blank");
  }

  return (
    <section className="mb-8 rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-600">
        Gmail connection
      </h2>
      <p className="mt-1 text-xs text-neutral-500">
        Connect your Google account so you can send outreach from your own Gmail. Open-tracking pixel
        is embedded automatically.
      </p>

      <div className="mt-4">
        {status.state === "loading" && (
          <div className="text-sm text-neutral-600">Checking connection…</div>
        )}

        {status.state === "not-signed-in" && (
          <div className="text-sm text-neutral-600">Sign in first, then connect Gmail here.</div>
        )}

        {status.state === "not-connected" && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={connect}
              className="rounded-md border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-100"
            >
              Connect Gmail
            </button>
            <span className="text-xs text-neutral-500">
              Opens Google in a new tab. Grants <code>gmail.send</code> scope only.
            </span>
          </div>
        )}

        {status.state === "connected" && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900">
              ✓ Connected
              {status.googleEmail ? ` · ${status.googleEmail}` : ""}
            </span>
            <button
              type="button"
              onClick={connect}
              className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Re-connect
            </button>
          </div>
        )}

        {status.state === "error" && (
          <div role="alert" className="text-sm text-red-700">
            {status.message}
          </div>
        )}
      </div>
    </section>
  );
}
