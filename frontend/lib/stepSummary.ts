const PLANNER_ACTION_LABELS: Record<string, string> = {
  enrich: "Research the company",
  persona: "Research the person",
  draft: "Write the email",
  sequence: "Plan the follow-ups",
  done: "Wrap up",
};

export function stepSummary(step: Record<string, unknown>): string {
  const agent = String(step.agent ?? "");

  if (agent === "planner") {
    const d = step.decision as { action?: string; reason?: string } | undefined;
    if (!d) return "Thought about the next step.";
    if (d.action === "done") return "All done — outreach pack is ready.";
    const label = PLANNER_ACTION_LABELS[d.action ?? ""] ?? d.action ?? "decide";
    return d.reason ? `Next up: ${label} — ${d.reason}` : `Next up: ${label}.`;
  }

  if (agent === "enrich") {
    const count = Number(step.sources ?? 0);
    return count
      ? `Gathered company info from ${count} sources.`
      : "Gathered company info.";
  }

  if (agent === "persona") {
    const count = Number(step.sources ?? 0);
    return count
      ? `Gathered info about the person from ${count} sources.`
      : "Gathered info about the person.";
  }

  if (agent === "draft") {
    const subject = String(step.subject ?? "");
    const tone = Number(step.tone_applied ?? 0);
    const tonePart = tone
      ? ` Matched your voice from ${tone} sample${tone === 1 ? "" : "s"}.`
      : "";
    return subject
      ? `Wrote an email — "${subject}".${tonePart}`
      : `Wrote an email.${tonePart}`;
  }

  if (agent === "sequencer") {
    const count = Number(step.step_count ?? 0);
    return count
      ? `Added ${count} follow-up emails (Day 3, 7, 14).`
      : "Added follow-up emails.";
  }

  return "Did some work.";
}
