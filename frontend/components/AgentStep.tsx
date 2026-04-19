import { themeFor } from "@/lib/agents";
import { stepSummary } from "@/lib/stepSummary";

type Props = {
  index: number;
  step: Record<string, unknown>;
};

export function AgentStep({ index, step }: Props) {
  const agentName = String(step.agent ?? "unknown");
  const theme = themeFor(agentName);
  const summary = stepSummary(step);

  return (
    <li
      className={`animate-fade-in flex items-start gap-3 rounded-lg border ${theme.border} bg-white p-4 shadow-sm`}
    >
      <div
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-50 text-base"
      >
        {theme.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-neutral-900">{theme.label}</span>
          <span className="text-xs text-neutral-600">Step {index + 1}</span>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-neutral-700">{summary}</p>
      </div>
    </li>
  );
}
