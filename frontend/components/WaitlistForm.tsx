"use client";

import { useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Status = "idle" | "submitting" | "success" | "duplicate" | "error";

type Props = {
  source?: string;
  variant?: "inline" | "boxed";
};

export function WaitlistForm({ source = "landing", variant = "boxed" }: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;
    setStatus("submitting");
    setErrorMsg(null);

    try {
      const resp = await fetch(`${API_BASE}/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role: role || null, source }),
      });
      if (!resp.ok) {
        const detail = await resp.text();
        throw new Error(detail || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { ok: boolean; duplicate: boolean };
      setStatus(data.duplicate ? "duplicate" : "success");
      if (!data.duplicate) {
        setEmail("");
        setRole("");
      }
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  const wrapperClass =
    variant === "boxed"
      ? "rounded-xl border border-neutral-200 bg-white p-5 shadow-sm"
      : "";

  if (status === "success" || status === "duplicate") {
    return (
      <div className={wrapperClass}>
        <p className="text-sm font-semibold text-emerald-700">
          {status === "success"
            ? "✓ You're in. We'll email when paid plans open."
            : "✓ You're already on the list."}
        </p>
        <p className="mt-1 text-xs text-neutral-600">
          First 100 signups get FIRST100 — 50% off Solo for life.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={wrapperClass}>
      {variant === "boxed" && (
        <div className="mb-4">
          <h3 className="text-base font-semibold text-neutral-900">
            Get early access
          </h3>
          <p className="mt-1 text-xs text-neutral-600">
            Join the waitlist. First 100 get 50% off Solo for life.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={status === "submitting"}
          className="flex-1 rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
        >
          {status === "submitting" ? "Joining…" : "Join waitlist"}
        </button>
      </div>

      {variant === "boxed" && (
        <input
          type="text"
          maxLength={80}
          placeholder="Your role (optional) — e.g. SDR, AE, Founder"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          disabled={status === "submitting"}
          className="mt-2 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
        />
      )}

      {status === "error" && (
        <p className="mt-2 text-xs text-red-600">{errorMsg ?? "Failed."}</p>
      )}
    </form>
  );
}
