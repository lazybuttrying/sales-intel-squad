import Link from "next/link";

export const metadata = {
  title: "About — Sales Intel Squad",
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
        What is this?
      </h1>
      <p className="mt-4 text-base leading-relaxed text-neutral-800">
        Sales Intel Squad writes personalized cold emails. Paste a LinkedIn or company link and an
        AI team returns a first email plus three follow-ups in about 30 seconds. Your signature and
        voice get baked in.
      </p>

      <Section title="What is a cold email?">
        <p>
          A "cold email" is the first email you send to someone who doesn't know you yet. In B2B,
          that usually means reaching a decision-maker at a company you'd like to work with.
        </p>
        <p>
          A <strong>good</strong> cold email is short, cites something specific about the
          recipient, ends with a low-friction ask, and comes from a real name — not a faceless
          "we". A <strong>bad</strong> one is a template and gets ignored.
        </p>
      </Section>

      <Section title="Why is this hard to do manually?">
        <p>
          To write a good email, you'd research the company (funding, product, recent news), read
          the person's LinkedIn (role, background, recent posts), pick a pain point that matches
          your offer, then draft the message. That's{" "}
          <strong>20 to 40 minutes per lead</strong>.
        </p>
        <p>
          SDRs try to contact 30–100 leads per day. Research at that pace isn't realistic, so most
          reps fall back to copy-paste templates, and reply rates crash to 1–3%.
        </p>
      </Section>

      <Section title="How this version works today">
        <Bullets
          items={[
            "You paste a link. Optionally set your name / company / one-line offer (once, stored on your device).",
            "A planner agent decides what research is needed.",
            "An enrichment agent gathers company facts via Tavily web search.",
            "A persona agent reads the person's public activity.",
            "A draft agent writes the email following cold-outreach rules (specific hook, named pain, outcome-focused value, soft CTA).",
            "A sequencer agent plans Day 3 / Day 7 / Day 14 follow-ups — value-add, async alternative, graceful close.",
            "You get both subject variants (direct + question), full body with your signature, and every follow-up.",
          ]}
        />
      </Section>

      <Section title="What the AI follows when writing">
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <Rule
            label="Hook"
            value="Cite the most specific research fact — a dollar figure, product name, dated launch — never the vaguest fact."
          />
          <Rule
            label="Voice ratio"
            value="'You / your' outnumbers 'I / we / our' roughly 2:1 — the email is about the prospect, not us."
          />
          <Rule
            label="Subject"
            value="5–7 words, sentence case, no punctuation (direct) or ending with '?' (question)."
          />
          <Rule
            label="CTA"
            value="Default to a soft content-share ('want me to send the 2-page breakdown?'). Only ask for a call when persona signals it."
          />
          <Rule
            label="Never"
            value="Fake urgency. 'Hope this finds you well.' Flattery. Invented facts or names."
            last
          />
        </div>
      </Section>

      <Section title="Who uses this?">
        <Bullets
          items={[
            "SDRs (Sales Development Reps) at B2B software companies",
            "Account Executives prospecting their own pipeline",
            "Founders doing early-stage sales themselves",
            "Growth marketers running outbound campaigns",
          ]}
        />
      </Section>

      <Section title="How is this different from existing tools?">
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <Row
            left="Apollo, ZoomInfo, Clearbit"
            right="Give you lead data (emails, phone numbers)."
            mine="We use that data to write the email."
          />
          <Row
            left="Outreach, Salesloft, HubSpot"
            right="Send sequences you wrote yourself."
            mine="We write the sequences."
          />
          <Row
            left="ChatGPT, Claude.ai"
            right="Write text if you prompt them well."
            mine="Our agents know sales patterns by default and carry your signature and tone."
            last
          />
        </div>
      </Section>

      <Section title="What's shipped · and what's next">
        <p>
          Today it drafts and drafts well, but it doesn't send or track replies. Here's the honest
          line between what's live and what would make it a real product.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Feature
            phase="Live"
            title="Sender profile in the signature"
            why="Your name, company, and one-line offer flow into the draft and are stored on-device for next time."
          />
          <Feature
            phase="Live"
            title="Write in your voice"
            why="Paste a few past emails — the AI matches your phrasing, sentence length, and quirks."
          />
          <Feature
            phase="Live"
            title="Two subject lines per run"
            why="A direct subject and a question subject, so you pick the one that fits."
          />
          <Feature
            phase="Live"
            title="Team + Analytics pages"
            why="Your history, subject variants, agent counts, and when-you-generate heatmap — all computed from runs you've done on this device."
          />
          <Feature
            phase="Soon"
            title="Send from Gmail, in one click"
            why="Click 'Send' and the email goes out from your real inbox, tracked."
          />
          <Feature
            phase="Soon"
            title="Save leads to HubSpot / Salesforce"
            why="Whatever the AI finds (company, role, pain point) auto-fills your CRM. No double entry."
          />
          <Feature
            phase="Next"
            title="Reply analytics"
            why="Not opens or clicks — actual replies. See which leads and pitches actually convert."
          />
          <Feature
            phase="Next"
            title="Team workspace with auth"
            why="Per-user history, manager view, shared guardrails. Today everything lives in your browser only."
          />
        </div>
      </Section>

      <Section title="How it's built">
        <Bullets
          items={[
            "Frontend: Next.js 15, Tailwind, deployed on Vercel.",
            "Backend: FastAPI + LangGraph, deployed on Railway. Streams events via Server-Sent Events.",
            "LLM: Groq (fast) for drafting. Tavily for web search.",
            "No server-side user accounts yet — all history lives in your browser's localStorage.",
          ]}
        />
      </Section>

      <Section title="How it could make money">
        <p>
          The path we'd pursue:
        </p>
        <Bullets
          items={[
            "Subscription — around $49 per rep per month for unlimited outreach.",
            "Pay-per-lead — a few cents per generated email pack, for solo founders and small teams.",
            "Enterprise API — integrate into HubSpot/Salesforce under their brand.",
          ]}
        />
        <p>
          Business case: if a rep saves 20 minutes per lead at 30 leads/day, that's ~10 hours/week
          per rep. Teams will pay a fraction of one engineer's salary to get those hours back.
        </p>
      </Section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/tutorial"
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
        >
          How to use it →
        </Link>
        <Link
          href="/"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Try it now
        </Link>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-neutral-900">{title}</h2>
      <div className="mt-3 space-y-3 text-base leading-relaxed text-neutral-800">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Feature({
  phase,
  title,
  why,
}: {
  phase: "Live" | "Soon" | "Next" | "Later";
  title: string;
  why: string;
}) {
  const phaseStyle =
    phase === "Live"
      ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
      : phase === "Soon"
        ? "bg-amber-50 text-amber-900 border border-amber-200"
        : phase === "Next"
          ? "bg-sky-50 text-sky-900 border border-sky-200"
          : "bg-neutral-100 text-neutral-700 border border-neutral-200";

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span
          className={`rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${phaseStyle}`}
        >
          {phase}
        </span>
        <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      </div>
      <p className="text-sm leading-relaxed text-neutral-700">{why}</p>
    </div>
  );
}

function Rule({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div
      className={`grid gap-1 p-4 sm:grid-cols-[140px_1fr] sm:gap-4 ${
        last ? "" : "border-b border-neutral-200"
      }`}
    >
      <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">{label}</div>
      <div className="text-sm text-neutral-800">{value}</div>
    </div>
  );
}

function Row({
  left,
  right,
  mine,
  last,
}: {
  left: string;
  right: string;
  mine: string;
  last?: boolean;
}) {
  return (
    <div
      className={`grid gap-3 p-4 sm:grid-cols-2 ${last ? "" : "border-b border-neutral-200"}`}
    >
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
          {left}
        </div>
        <div className="mt-1 text-sm text-neutral-800">{right}</div>
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Sales Intel Squad
        </div>
        <div className="mt-1 text-sm text-neutral-800">{mine}</div>
      </div>
    </div>
  );
}
