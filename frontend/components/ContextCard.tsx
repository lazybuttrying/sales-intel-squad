import { themeFor, type AgentKey } from "@/lib/agents";

type Props = {
  agent: AgentKey;
  content: string;
};

export function ContextCard({ agent, content }: Props) {
  const theme = themeFor(agent);
  return (
    <div className={`animate-fade-in rounded-lg border ${theme.border} ${theme.surface} p-4`}>
      <div className="mb-3 flex items-center gap-2">
        <span aria-hidden="true" className="text-base">
          {theme.icon}
        </span>
        <span className="text-sm font-semibold text-neutral-900">{theme.label}</span>
      </div>
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-800">
        {content}
      </div>
    </div>
  );
}
