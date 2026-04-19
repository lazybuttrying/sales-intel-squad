import Link from "next/link";

export const metadata = {
  title: "Tutorial — Sales Intel Squad",
};

export default function TutorialPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
        How to use it
      </h1>
      <p className="mt-4 text-base leading-relaxed text-neutral-800">
        Seven steps. The first time takes ~2 minutes (you fill in your details once). Every lead
        after that is ~90 seconds start-to-finish.
      </p>

      <Step
        n={1}
        title="Set your sender profile (once)"
        body="On the home page, open 'Your details' under the URL box. Fill in your name, your company, and a one-line description of what you help with. The AI uses this for the signature and to ground the value paragraph."
        example="Name: Alex Park · Company: Acme Observability · Offer: We help Series B AI platforms cut agent p99 latency"
        tip="Saved in this browser only. Do it once — the form remembers you next time."
      />
      <Step
        n={2}
        title="Optional: paste 1–3 of your past emails"
        body="Open the 'Tone studio' panel above the form and paste emails you've actually sent. The draft will match your phrasing, sentence length, and quirks. Leave it blank if you want a neutral default voice."
      />
      <Step
        n={3}
        title="Find a lead and paste the link"
        body="A lead is anyone you'd like to sell to. The easiest starting point is a LinkedIn profile — open LinkedIn, find someone whose role fits your product, and copy the profile URL. A company's About page URL also works."
        example="https://linkedin.com/in/jane-doe-vp-engineering"
      />
      <Step
        n={4}
        title="Click Generate outreach (or try the sample)"
        body="Paste the URL, click the button. First time? Click 'Or see a sample result' underneath — it runs an offline demo so you know what the output looks like without using up API budget."
      />
      <Step
        n={5}
        title="Watch the AI team work (~30 seconds)"
        body="Progress streams in real time:"
        list={[
          "🗺️ Planner — decides what research runs next",
          "🏢 Enrichment — pulls company facts via web search",
          "👤 Persona — reads the person's public activity",
          "✉️ Draft — picks a specific pain point and writes the email",
          "📬 Sequencer — plans Day 3 / Day 7 / Day 14 follow-ups",
        ]}
      />
      <Step
        n={6}
        title="Review — pick a subject, skim the body"
        body="You get two subject lines (a direct one and a question). Pick whichever fits the lead. Check the body for three things:"
        list={[
          "A specific hook — a real fact about them, not 'hope this finds you well'",
          "A clear pain — named concretely ('tracing fragmentation'), not vague",
          "A soft ask — default is 'want me to send the 2-page breakdown?'; change to a call ask only for senior prospects actively evaluating",
        ]}
        tip="The AI is a draft, not a final answer. 30 seconds of polish beats 30 minutes from scratch."
      />
      <Step
        n={7}
        title="Copy, send, and queue the follow-ups"
        body="Click 'Copy email' or use the Export bar to save the full pack. Paste into Gmail, Outlook, Apollo — whatever you send from. If they don't reply in 3 days, send the Day 3 follow-up (it's a value-add, no ask). Day 7 swaps to an async alternative. Day 14 closes the loop gracefully."
      />

      <div className="mt-12 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-neutral-900">See your own history</h2>
        <p className="mt-2 text-base leading-relaxed text-neutral-800">
          Every generation is saved in your browser. Two pages read from that history:
        </p>
        <ul className="mt-3 space-y-2 text-base leading-relaxed text-neutral-800">
          <li className="flex gap-2">
            <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
            <span>
              <Link href="/team" className="font-semibold underline-offset-4 hover:underline">
                /team
              </Link>{" "}
              — your sender profile, recent activity, which agents have run, the subjects you've
              generated most.
            </span>
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
            <span>
              <Link href="/analytics" className="font-semibold underline-offset-4 hover:underline">
                /analytics
              </Link>{" "}
              — total drafts, runs-over-time chart, subject A/B variants, agents used most,
              when-you-generate heatmap.
            </span>
          </li>
        </ul>
        <p className="mt-3 text-sm text-neutral-600">
          Up to 50 runs are kept. Older runs drop off. Clear history anytime from either page.
        </p>
      </div>

      <div className="mt-10 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-neutral-900">Tips that make a big difference</h2>
        <ul className="mt-3 space-y-3 text-base leading-relaxed text-neutral-800">
          <li>
            <strong className="font-semibold text-neutral-900">Better lead = better email.</strong>{" "}
            A senior person with public LinkedIn posts produces a much sharper email than an empty
            profile. If the output feels generic, try a more senior lead.
          </li>
          <li>
            <strong className="font-semibold text-neutral-900">Keep the offer line tight.</strong>{" "}
            Your one-line offer is what the draft leans on for the value paragraph. "We help Series
            B AI platforms cut agent p99 latency" beats "We offer scalable AI solutions".
          </li>
          <li>
            <strong className="font-semibold text-neutral-900">Edit freely.</strong> The AI follows
            rules (2:1 you/I ratio, specific hook, soft CTA) but doesn't know your deal
            particulars — change details the AI can't know.
          </li>
          <li>
            <strong className="font-semibold text-neutral-900">Don't spam.</strong> Being able to
            generate 100 emails an hour doesn't mean you should send 100. Quality leads, quality
            sends.
          </li>
        </ul>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/about"
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
        >
          ← What is this?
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

function Step({
  n,
  title,
  body,
  example,
  list,
  tip,
}: {
  n: number;
  title: string;
  body: string;
  example?: string;
  list?: string[];
  tip?: string;
}) {
  return (
    <section className="mt-8 flex gap-3 sm:gap-4">
      <div
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-300 bg-white text-sm font-semibold text-neutral-800"
      >
        {n}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
        <p className="mt-1 text-base leading-relaxed text-neutral-800">{body}</p>
        {list && (
          <ul className="mt-3 space-y-1.5 text-base text-neutral-800">
            {list.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
        {example && (
          <div className="mt-3 break-all rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono text-xs text-neutral-700 sm:text-sm">
            {example}
          </div>
        )}
        {tip && (
          <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span className="font-semibold">Tip:</span> {tip}
          </p>
        )}
      </div>
    </section>
  );
}
