import Link from "next/link";

import { CheckoutButton } from "@/components/CheckoutButton";

export const metadata = {
  title: "Pricing — Sales Intel Squad",
};

type Tier = {
  name: string;
  price: string;
  cadence: string;
  tagline: string;
  cta:
    | { kind: "link"; label: string; href: string }
    | { kind: "checkout"; label: string; plan: "solo" | "team"; promoCode?: string };
  highlight?: boolean;
  includes: string[];
  best: string;
};

const TIERS: Tier[] = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    tagline: "Try it on real leads, no card.",
    cta: { kind: "link", label: "Start free", href: "/sign-up" },
    best: "Solo founder testing the product before buying.",
    includes: [
      "10 lead generations / month",
      "Email + 3 follow-ups per lead",
      "Two subject variants (direct + question)",
      "Tone matching from your past emails",
      "Copy / Open in Gmail / JSON export",
    ],
  },
  {
    name: "Solo",
    price: "$29",
    cadence: "per month",
    tagline: "Replace 30 minutes per lead with 30 seconds.",
    cta: { kind: "checkout", label: "Start 7-day trial", plan: "solo", promoCode: "FIRST100" },
    highlight: true,
    best: "AEs and founders running their own outbound.",
    includes: [
      "200 lead generations / month",
      "Everything in Free",
      "Saved sender profile + voice library",
      "Reply analytics (when shipped)",
      "Email support",
    ],
  },
  {
    name: "Team",
    price: "$99",
    cadence: "per month, up to 5 seats",
    tagline: "One source of truth for your SDR team.",
    cta: { kind: "checkout", label: "Subscribe to Team", plan: "team", promoCode: "FIRST100" },
    best: "5-person SDR/BDR teams that share templates and want manager visibility.",
    includes: [
      "1,000 lead generations / month, pooled",
      "Everything in Solo",
      "Team dashboard (pulse, activity, guardrails)",
      "Shared tone library + approved templates",
      "CRM-ready JSON export",
      "Priority support",
    ],
  },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "What counts as one 'lead generation'?",
    a: "One pasted URL → one full pack (research + first email + 3 follow-ups). Re-runs on the same URL within 24 hours don't re-count.",
  },
  {
    q: "Do I need my own Anthropic / Tavily keys?",
    a: "No. The paid plans bundle model and search costs. Average per-lead cost is about $0.02 — we keep the margin and you stop juggling API keys.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Monthly plans cancel at the end of the cycle. No annual lock-in.",
  },
  {
    q: "What if I run out of leads mid-month?",
    a: "Top-up packs ($10 / 100 leads) or upgrade. We never silently overcharge.",
  },
  {
    q: "Will my emails or prospect data be used for training?",
    a: "No. Your tone samples and prospect URLs stay yours. We don't train models on your data.",
  },
  {
    q: "Do you offer a discount for early users?",
    a: "Yes — the first 100 paid users get 50% off for life. Use code FIRST100.",
  },
];

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mx-auto max-w-2xl text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-neutral-600 shadow-sm">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          50% off for life · first 100 users · code FIRST100
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
          Pricing that pays for itself in week one.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-neutral-700">
          One rep saves 5+ hours a week. The Solo plan costs less than one hour of their time.
          Start free, upgrade when you've felt the difference.
        </p>
      </header>

      <section className="mt-10 grid gap-5 md:grid-cols-3">
        {TIERS.map((tier) => (
          <article
            key={tier.name}
            className={`flex flex-col rounded-xl border bg-white p-6 shadow-sm ${
              tier.highlight
                ? "border-neutral-900 ring-2 ring-neutral-900/10"
                : "border-neutral-200"
            }`}
          >
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-neutral-900">{tier.name}</h2>
              {tier.highlight && (
                <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  Most popular
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-neutral-600">{tier.tagline}</p>

            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold tracking-tight text-neutral-900">
                {tier.price}
              </span>
              <span className="text-sm text-neutral-500">/{tier.cadence}</span>
            </div>

            <ul className="mt-5 space-y-2 text-sm text-neutral-800">
              {tier.includes.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[2px] text-emerald-600">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <p className="mt-5 rounded-md bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600">
              <strong className="font-semibold text-neutral-800">Best for:</strong> {tier.best}
            </p>

            {tier.cta.kind === "link" ? (
              <Link
                href={tier.cta.href}
                className={`mt-6 inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-semibold transition ${
                  tier.highlight
                    ? "bg-neutral-900 text-white hover:bg-neutral-800"
                    : "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
                }`}
              >
                {tier.cta.label}
              </Link>
            ) : (
              <CheckoutButton
                plan={tier.cta.plan}
                label={tier.cta.label}
                promoCode={tier.cta.promoCode}
                highlight={tier.highlight}
              />
            )}
          </article>
        ))}
      </section>

      <section className="mt-14 rounded-xl border border-neutral-200 bg-neutral-50 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-neutral-900">The math</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-700">
          A SDR earning $60k/year costs roughly $30/hour fully loaded. They spend 20–40 minutes
          per lead on research and writing. At 100 leads/month, that's 33–66 hours — about
          $1,000–$2,000 of their time. The Solo plan at <strong>$29</strong> recovers that on
          lead #2.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold text-neutral-900">Frequently asked</h2>
        <dl className="mt-5 divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white">
          {FAQS.map((faq) => (
            <div key={faq.q} className="px-5 py-4">
              <dt className="text-sm font-semibold text-neutral-900">{faq.q}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-neutral-700">{faq.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-14 rounded-xl border border-neutral-900 bg-neutral-900 p-8 text-center text-white">
        <h2 className="text-xl font-semibold">Still on the fence?</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-300">
          Run one real lead through it. If the email isn't better than what you'd write in 20
          minutes, walk away — Free is free.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center justify-center rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
        >
          Try a lead now →
        </Link>
      </section>
    </main>
  );
}
