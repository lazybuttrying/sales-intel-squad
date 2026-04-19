export type ExportPayload = {
  source_url: string;
  generated_at: string;
  research: { company: string; persona: string };
  outreach: {
    email: { subject: string; subject_alt?: string; body: string };
    followups: Array<{ day: number; subject: string; body: string }>;
  };
};

export function buildCrmPayload(args: {
  sourceUrl: string;
  company: string;
  persona: string;
  email: { subject: string; subject_alt?: string; body: string };
  sequence: Array<{ day: number; subject: string; body: string }>;
}): ExportPayload {
  return {
    source_url: args.sourceUrl,
    generated_at: new Date().toISOString(),
    research: {
      company: args.company,
      persona: args.persona,
    },
    outreach: {
      email: args.email,
      followups: args.sequence,
    },
  };
}

export function gmailComposeUrl(subject: string, body: string) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function mailtoUrl(subject: string, body: string) {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
