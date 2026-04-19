# Salesforce cold-email guide — what we adopted

Source: Salesforce "17 Cold Email Templates for Sales" ([salesforce.com/blog/cold-email-templates](https://www.salesforce.com/blog/cold-email-templates/)) and adjacent best-practice literature.

Most of the article overlaps with what was already encoded in `draft.py`. This page tracks what's new and what we explicitly skipped.

## Adopted

### Voice ratio 2:1

> Across the full body, "you / your" must outnumber "I / we / our / my" by roughly 2:1.

The email is about the prospect, not the sender. This is the single biggest lever for "does this sound like a template or does it sound like the sender actually cares." Added as an explicit rule in the draft SYSTEM prompt.

### Subject length cap: 5–7 words

> Best-performing subjects are under 7 words.

Tightened from "5–8" to "5–7" in both draft and sequencer SYSTEM prompts.

### CTA tiers (Mode A vs B)

> Don't push meeting asks in the first email. Offer something smaller — a PDF, a quick example, a short brief.

Draft now has two CTA modes:
- Mode A — traditional call ask
- Mode B — content-share ("Want me to send…?", "Want a quick example…?")

Default is Mode B. Mode A only when persona research strongly signals the prospect is senior and actively evaluating.

Day 3 / Day 7 / Day 14 sequence was already aligned — value-add → async alternative → graceful close.

### Sentence-case subjects

The original prompt used all-lowercase. Updated to sentence case (first word capitalized, rest lowercase unless proper noun). More formal, still conversational.

## Skipped

### 17 explicit templates

Salesforce presents template categories (referral, pain-point, problem-agitate-solve, challenger, etc.). Our 4-paragraph structure already instantiates PAS and pain-point. Adding a template switcher in the UI is scope creep for this demo — a user would have to pick a template, which adds cognitive load without measurable upside.

Kept implicit as the baseline output.

### Referral / mutual connection angle

The referral template opens with "{Mutual connection} suggested I reach out." We'd need a new input field for mutual connections, which:
- Most users won't have
- Can't be researched from a URL alone

Not worth the UI cost for a demo. Add later if the data becomes available.

### A/B testing infrastructure

Salesforce suggests systematic subject A/B testing with winner declaration and confidence intervals. We already return two subject variants per run — users can pick. Full A/B pipelines need:
- Reply tracking (we don't have it)
- Statistical aggregation (meaningless at single-user scale)

Keep the subject-variant generation. Skip the statistics.

## Rules that were already present

For completeness — these were in `draft.py` before the Salesforce pass:

- 4-paragraph structure (HOOK/PAIN/VALUE/CTA)
- Specific-fact hook (never vague)
- Outcome-focused value (not feature)
- No flattery, no "hope this finds you well", no fake urgency
- "Likely" qualifier when genuinely uncertain
- 15-minute-call default CTA (now reframed as Mode A, not default)

## Related

- [./prompt-rules.md](./prompt-rules.md) — the full current rules
- [../architecture/backend-agents.md](../architecture/backend-agents.md) — where the rules live in code
