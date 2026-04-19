export type AgentEvent = {
  node: string;
  steps?: Array<Record<string, unknown>>;
  company_context?: string;
  persona_context?: string;
  draft_email?: { subject: string; subject_alt?: string; body: string };
  sequence?: Array<{ day: number; subject: string; body: string }>;
  done?: boolean;
  message?: string;
};

export type SenderPayload = {
  name?: string;
  company?: string;
  offer?: string;
};

export class QuotaExceededError extends Error {
  detail: Record<string, unknown>;
  constructor(detail: Record<string, unknown>) {
    super(typeof detail.message === "string" ? detail.message : "Quota exceeded");
    this.name = "QuotaExceededError";
    this.detail = detail;
  }
}

export async function* streamLead(
  apiBase: string,
  url: string,
  toneSamples: string[] = [],
  sender: SenderPayload = {},
  identityHeaders: Record<string, string> = {},
  templateId: string = "",
): AsyncGenerator<AgentEvent> {
  const resp = await fetch(`${apiBase}/leads/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...identityHeaders },
    body: JSON.stringify({
      url,
      tone_samples: toneSamples,
      sender_name: sender.name ?? "",
      sender_company: sender.company ?? "",
      sender_offer: sender.offer ?? "",
      template_id: templateId,
    }),
  });

  if (resp.status === 429) {
    let detail: Record<string, unknown> = {};
    try {
      const body = (await resp.json()) as { detail?: Record<string, unknown> };
      detail = body.detail ?? {};
    } catch {
      // ignore — fall through with empty detail
    }
    throw new QuotaExceededError(detail);
  }

  if (!resp.ok || !resp.body) {
    throw new Error(`Request failed: ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";

    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith("data:")) continue;
      const json = line.slice(5).trim();
      if (!json) continue;
      try {
        yield JSON.parse(json) as AgentEvent;
      } catch {
        // ignore malformed chunks
      }
    }
  }
}
