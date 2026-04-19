"use client";

import { useUser } from "@clerk/nextjs";
import { useId, useState } from "react";

import { GmailConnection } from "@/components/GmailConnection";
import { SubscriptionCard } from "@/components/SubscriptionCard";
import { useSenderProfile } from "@/lib/senderProfile";

export default function SettingsPage() {
  const { user, isLoaded } = useUser();
  const [sender, setSender] = useSenderProfile();
  const [saveFlash, setSaveFlash] = useState<"idle" | "saved">("idle");
  const nameId = useId();
  const companyId = useId();
  const offerId = useId();

  function handleSave() {
    setSaveFlash("saved");
    setTimeout(() => setSaveFlash("idle"), 1800);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Your details appear in every email signature. Saved to your account — synced across devices.
        </p>
      </header>

      <section className="mb-8 rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-600">Account</h2>
        {isLoaded && user ? (
          <div className="mt-2 text-sm text-neutral-800">
            <div className="font-medium">{user.fullName || user.username || "—"}</div>
            <div className="text-neutral-600">{user.primaryEmailAddress?.emailAddress}</div>
          </div>
        ) : (
          <div className="mt-2 text-sm text-neutral-600">Loading…</div>
        )}
      </section>

      <SubscriptionCard />

      <GmailConnection />

      <section className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-600">Sender profile</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Used as the signature and signal for every email the agents generate.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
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
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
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
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Saved automatically
          </button>
          {saveFlash === "saved" && (
            <span role="status" className="text-xs text-emerald-700">
              ✓ Confirmed
            </span>
          )}
          <span className="text-xs text-neutral-500">
            Changes sync to your account within a second.
          </span>
        </div>
      </section>
    </main>
  );
}
