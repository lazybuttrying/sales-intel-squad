"use client";

import { useId, useState } from "react";

import { useSenderProfile, type SenderProfile } from "@/lib/senderProfile";

export type { SenderProfile };

type Props = {
  disabled?: boolean;
  onSubmit: (url: string, sender: SenderProfile) => void;
  onDemo?: () => void;
};

export function LeadForm({ disabled, onSubmit, onDemo }: Props) {
  const [url, setUrl] = useState("");
  const [sender, setSender] = useSenderProfile();
  const urlId = useId();
  const nameId = useId();
  const companyId = useId();
  const offerId = useId();

  const hasAnySender = !!(sender.name || sender.company || sender.offer);

  return (
    <div className="space-y-3">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) onSubmit(url.trim(), sender);
        }}
      >
        <label htmlFor={urlId} className="sr-only">
          Lead URL
        </label>
        <input
          id={urlId}
          type="url"
          required
          autoComplete="url"
          inputMode="url"
          placeholder="Paste a LinkedIn profile or company URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={disabled}
          aria-describedby={`${urlId}-help`}
          className="flex-1 rounded-md border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled}
          className="rounded-md bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
        >
          {disabled ? "Working…" : "Generate outreach"}
        </button>
      </form>
      <p id={`${urlId}-help`} className="sr-only">
        Paste a link to a person on LinkedIn or a company home page.
      </p>

      <details
        open={!hasAnySender}
        className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700"
      >
        <summary className="cursor-pointer select-none font-medium text-neutral-900">
          Your details{" "}
          <span className="font-normal text-neutral-500">
            {hasAnySender ? "— used in the email signature" : "— optional, improves the email"}
          </span>
        </summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor={nameId} className="mb-1 block text-xs font-medium text-neutral-700">
              Your name
            </label>
            <input
              id={nameId}
              type="text"
              autoComplete="name"
              placeholder="Alex Park"
              value={sender.name}
              onChange={(e) => setSender((s) => ({ ...s, name: e.target.value }))}
              disabled={disabled}
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
            />
          </div>
          <div>
            <label htmlFor={companyId} className="mb-1 block text-xs font-medium text-neutral-700">
              Your company
            </label>
            <input
              id={companyId}
              type="text"
              autoComplete="organization"
              placeholder="Acme Observability"
              value={sender.company}
              onChange={(e) => setSender((s) => ({ ...s, company: e.target.value }))}
              disabled={disabled}
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={offerId} className="mb-1 block text-xs font-medium text-neutral-700">
              One-line offer
            </label>
            <input
              id={offerId}
              type="text"
              placeholder="We help Series B AI platforms cut agent p99 latency"
              value={sender.offer}
              onChange={(e) => setSender((s) => ({ ...s, offer: e.target.value }))}
              disabled={disabled}
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-50"
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          Saved on this device. Sign in to sync across devices — edit in{" "}
          <a href="/settings" className="underline-offset-2 hover:underline">
            Settings
          </a>
          .
        </p>
      </details>

      {onDemo && (
        <button
          type="button"
          onClick={onDemo}
          disabled={disabled}
          className="text-sm text-neutral-600 underline-offset-4 hover:text-neutral-900 hover:underline disabled:opacity-50"
        >
          Or see a sample result →
        </button>
      )}
    </div>
  );
}
