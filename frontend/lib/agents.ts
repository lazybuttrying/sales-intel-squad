export type AgentKey =
  | "planner"
  | "enrich"
  | "persona"
  | "draft"
  | "sequencer"
  | "unknown";

export type AgentTheme = {
  label: string;
  role: string;
  icon: string;
  dot: string;
  border: string;
  badge: string;
  surface: string;
};

export const AGENT_THEME: Record<AgentKey, AgentTheme> = {
  planner: {
    label: "Coordinator",
    role: "Decides what to do next",
    icon: "🧭",
    dot: "bg-violet-500",
    border: "border-violet-200",
    badge: "bg-violet-50 text-violet-800 border border-violet-200",
    surface: "bg-violet-50/40",
  },
  enrich: {
    label: "Company research",
    role: "Looks up the company",
    icon: "🏢",
    dot: "bg-sky-500",
    border: "border-sky-200",
    badge: "bg-sky-50 text-sky-800 border border-sky-200",
    surface: "bg-sky-50/40",
  },
  persona: {
    label: "Person research",
    role: "Looks up the person",
    icon: "👤",
    dot: "bg-emerald-500",
    border: "border-emerald-200",
    badge: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    surface: "bg-emerald-50/40",
  },
  draft: {
    label: "Email writer",
    role: "Writes the first email",
    icon: "✉️",
    dot: "bg-amber-500",
    border: "border-amber-200",
    badge: "bg-amber-50 text-amber-900 border border-amber-200",
    surface: "bg-amber-50/40",
  },
  sequencer: {
    label: "Follow-up writer",
    role: "Plans the follow-ups",
    icon: "📬",
    dot: "bg-pink-500",
    border: "border-pink-200",
    badge: "bg-pink-50 text-pink-800 border border-pink-200",
    surface: "bg-pink-50/40",
  },
  unknown: {
    label: "Teammate",
    role: "",
    icon: "•",
    dot: "bg-neutral-400",
    border: "border-neutral-200",
    badge: "bg-neutral-50 text-neutral-700 border border-neutral-200",
    surface: "bg-neutral-50",
  },
};

export function themeFor(name: string): AgentTheme {
  return AGENT_THEME[name as AgentKey] ?? AGENT_THEME.unknown;
}
