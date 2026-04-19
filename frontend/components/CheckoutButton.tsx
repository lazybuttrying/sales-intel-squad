"use client";

import { useUser } from "@clerk/nextjs";
import { useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Props = {
  plan: "solo" | "team";
  label: string;
  highlight?: boolean;
  promoCode?: string;
};

export function CheckoutButton({ plan, label, highlight, promoCode }: Props) {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    setLoading(true);
    setError(null);
    try {
      const email = user?.primaryEmailAddress?.emailAddress;
      const resp = await fetch(`${API_BASE}/billing/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, promo_code: promoCode, email }),
      });
      if (!resp.ok) {
        const detail = await resp.text();
        throw new Error(detail || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { url: string };
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={startCheckout}
        disabled={loading}
        className={`mt-6 inline-flex w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-semibold transition ${
          highlight
            ? "bg-neutral-900 text-white hover:bg-neutral-800"
            : "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
        } disabled:opacity-60`}
      >
        {loading ? "Redirecting…" : label}
      </button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
