"use client";

import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

type Headline = {
  publish: boolean;
  sample: number;
  open_rate: number;
  reply_rate: number;
  positive_rate: number;
};

export function ReplyRateBadge() {
  const [data, setData] = useState<Headline | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/analytics/headline`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Headline | null) => {
        if (!cancelled) setData(j);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data || !data.publish) return null;

  return (
    <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      {pct(data.reply_rate)} reply rate · {pct(data.open_rate)} open
      <span className="font-normal text-emerald-700">
        from {data.sample.toLocaleString()} real sends
      </span>
    </div>
  );
}

function pct(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}
