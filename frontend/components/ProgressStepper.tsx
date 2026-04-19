import { themeFor, type AgentKey } from "@/lib/agents";

const PIPELINE: AgentKey[] = ["enrich", "persona", "draft", "sequencer"];

type Props = {
  steps: Array<Record<string, unknown>>;
  running: boolean;
};

export function ProgressStepper({ steps, running }: Props) {
  const completed = new Set<string>();
  let currentIndex = -1;

  steps.forEach((s) => {
    const agent = String(s.agent ?? "");
    if (agent !== "planner" && agent !== "unknown") {
      completed.add(agent);
    }
  });

  if (running) {
    currentIndex = PIPELINE.findIndex((key) => !completed.has(key));
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={running}
      aria-label="Agent pipeline progress"
      className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
    >
      <div className="mb-3 text-sm font-semibold text-neutral-800">
        {running ? "The team is working…" : "All done"}
      </div>
      <ol className="flex items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none" }}>
        {PIPELINE.map((key, i) => {
          const theme = themeFor(key);
          const done = completed.has(key);
          const active = i === currentIndex;
          return (
            <li key={key} className="flex min-w-[140px] flex-1 items-center gap-2">
              <div
                aria-hidden="true"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-base transition ${
                  done
                    ? `${theme.border} bg-white`
                    : active
                      ? "border-amber-500 bg-amber-50"
                      : "border-neutral-200 bg-neutral-50 opacity-60"
                }`}
              >
                {theme.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`truncate text-sm font-medium ${
                    done ? "text-neutral-900" : active ? "text-amber-900" : "text-neutral-500"
                  }`}
                >
                  {theme.label}
                </div>
                <div className="text-xs text-neutral-600">
                  {done ? "✓ done" : active ? "working…" : "queued"}
                </div>
              </div>
              {i < PIPELINE.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`h-px flex-1 transition ${done ? "bg-neutral-400" : "bg-neutral-200"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
