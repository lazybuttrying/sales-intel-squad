# Cold-email SYSTEM prompt rules

What the `draft.py` and `sequencer.py` SYSTEM prompts enforce. Edit rules here, not in the UI.

## 4-paragraph body structure (draft)

| Paragraph | Words | Role | Key constraint |
|---|---|---|---|
| HOOK | 1–2 sentences, 20–30 words | Reference the MOST SPECIFIC research fact — a dollar figure, product name, date, customer name, headcount number. | Never pick the vaguest fact. "Raised $30B at $380B valuation" > "recent funding". No flattery. |
| PAIN | 2–3 sentences, 25–40 words | Connect the specific fact to a named problem. Name the problem in one phrase ("tracing fragmentation", "compliance review queue"). | "Likely" / "probably" only when genuinely uncertain. Never fabricate. |
| VALUE | 1–2 sentences, 25–40 words | OUTCOME, not feature. Use numbers and named results. When `<sender_profile>` is provided, speak as that sender. | Don't invent company names or customer references. |
| CTA | 1 sentence, 10–15 words | Low-commitment. Mode A (call ask) or Mode B (content-share). **Default to Mode B.** Only Mode A when research strongly signals evaluation. | — |

Total body: 95–140 words.

## Mode B CTA (default)

> "Want me to send the 2-page breakdown?" or "Want a quick example from a similar-stage team?"

Mode A: `"Worth a 15-minute call next Tuesday or Wednesday?"` — only when the persona research strongly suggests the prospect is senior and actively evaluating vendors.

## Voice ratio

Across the full body, `you / your` occurrences must outnumber `I / we / our / my` by roughly 2:1. The email is about the prospect, not the sender.

This is from Salesforce's cold-email guide ([./salesforce-alignment.md](./salesforce-alignment.md)).

## Sign-off

- If `<sender_profile>` has a name, end with:
  ```
  — {sender_name}
  {sender_company}
  ```
  (company line only if sender_company is non-empty)
- Otherwise: `— Best,`.
- Never invent a sender name or company.

See [./sender-profile.md](./sender-profile.md) for how sender data gets into the prompt.

## Greeting

- Persona names a specific person → `Hi {first_name},`
- Otherwise → `Hi there,`
- Never invent a name.

## Subject lines (two per run)

- **subject** (Direct): names the topic or outcome. 5–7 words. Sentence case (first word capped, rest lowercase unless proper noun). No punctuation at end.
- **subject_alt** (Question): asks something real tied to the research. 5–7 words. Sentence case. Ends with `?`.

Frontend presents both as A/B choices in `EmailPreview`.

## Follow-up sequence (sequencer)

Day 3, 7, 14. Each body 60–100 words. Shared rules:

- Subject: 5–7 words, sentence case, no punctuation except Day 7 question.
- Sign-off: same as draft (sender-aware).

Per-day angle:
| Day | Angle | What changes |
|---|---|---|
| 3 | VALUE ADD | Share a specific insight/data point. Do NOT ask for a call. Pure value. |
| 7 | DIFFERENT CTA | Drop the call ask. Swap for async alternative — 2-page PDF, 5-min Loom, short brief. Lower commitment. |
| 14 | GRACEFUL CLOSE | Acknowledge timing may be off. No guilt. "I'll stop reaching out unless you say otherwise." |

## JSON output format

Both agents respond with JSON only:

Draft:
```json
{"subject": "...", "subject_alt": "...", "body": "..."}
```

Sequencer:
```json
{"steps": [{"day": 3, "subject": "...", "body": "..."}, ...]}
```

Parsed with `parse_json_lenient` which strips ```json``` fences. See [../backend/prompting-helpers.md](../backend/prompting-helpers.md).

## Related

- [./salesforce-alignment.md](./salesforce-alignment.md)
- [./sender-profile.md](./sender-profile.md)
- [../architecture/backend-agents.md](../architecture/backend-agents.md)
