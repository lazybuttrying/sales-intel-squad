import { themeFor, type AgentKey } from "@/lib/agents";

const TEAMMATES: AgentKey[] = ["enrich", "persona", "draft", "sequencer"];

export function Explainer() {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="grid gap-6 md:grid-cols-3">
        <Stage step="1" title="You paste a link">
          <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
            linkedin.com/in/jane-doe
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            A prospect — a person or a company.
          </p>
        </Stage>

        <Stage step="2" title="An AI team does the work">
          <ul className="flex flex-wrap gap-1.5" aria-label="Teammates">
            {TEAMMATES.map((key) => {
              const t = themeFor(key);
              return (
                <li
                  key={key}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${t.badge}`}
                >
                  <span aria-hidden="true">{t.icon}</span>
                  {t.label}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-sm text-neutral-600">
            Four specialists, plus a coordinator keeping them on track.
          </p>
        </Stage>

        <Stage step="3" title="You get outreach, ready">
          <ul className="space-y-1 text-sm text-neutral-800">
            <li>A personalized first email</li>
            <li>Three follow-ups (Day 3, 7, 14)</li>
            <li>Delivered in about 30 seconds</li>
          </ul>
          <p className="mt-2 text-sm text-neutral-600">
            Copy it into your email tool and send.
          </p>
        </Stage>
      </div>
    </div>
  );
}

function Stage({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white">
          {step}
        </span>
        <span className="text-sm font-medium text-neutral-900">{title}</span>
      </div>
      {children}
    </div>
  );
}
