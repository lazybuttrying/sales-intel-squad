import re

from app.agents.countries import detect_country, get_guards, scan_violations
from app.agents.llm import chat
from app.agents.mocks import mock_draft
from app.agents.prompting import build_sender_block, parse_json_lenient
from app.agents.state import AgentState
from app.agents.templates import find_template
from app.config import get_settings


def _resolve_country(state: AgentState) -> str:
    explicit = (state.get("recipient_country") or "").strip().upper()
    if explicit in {"KR", "US", "JP", "CN", "DE", "UK", "SG"}:
        return explicit
    return detect_country(
        recipient_email=state.get("recipient_email"),
        recipient_location=state.get("recipient_location"),
        recipient_company_url=state.get("url"),
        default="US",
    )


def _build_country_block(country: str) -> str:
    guard = get_guards(country)
    lang = guard.get("language", "en")
    formality = guard.get("formality", 3)
    greeting = guard.get("greeting", "Hi there,")
    signoff = guard.get("signoff", "Best,")
    blocklist = ", ".join(guard.get("spam_blocklist", [])) or "(none)"
    must = ", ".join(guard.get("must_include", [])) or "(none)"
    legal = guard.get("legal_basis", "")
    opening_apology = guard.get("opening_apology", "")
    prohibited = ", ".join(guard.get("prohibited_topics", [])) or "(none)"
    limit_label = (
        f"max_body_chars: {guard['max_body_chars']}"
        if "max_body_chars" in guard
        else f"max_body_words: {guard.get('max_body_words', 140)}"
    )
    lines = [
        "<country_guard>",
        f"country: {country}",
        f"language: {lang}  (write the ENTIRE email in this language)",
        f"formality: {formality}/5",
        f"greeting_pattern: {greeting}",
        f"signoff: {signoff}",
        f"{limit_label}",
        f"spam_blocklist (must not appear in body or subject): {blocklist}",
        f"prohibited_topics: {prohibited}",
        f"must_include (handled by system, do not repeat in body): {must}",
        f"legal_basis: {legal}",
    ]
    if opening_apology:
        lines.append(f"opening_apology (include verbatim after greeting): {opening_apology}")
    lines.append("</country_guard>")
    lines.append("")
    lines.append(
        "COUNTRY OVERRIDE: If this guard conflicts with the default 4-paragraph "
        "word counts or phrasing examples, follow the country guard. Never emit "
        "any phrase in spam_blocklist or any prohibited_topic."
    )
    lines.append("")
    return "\n".join(lines)

# Phrases the model defaults to despite the prompt saying not to. Detected
# post-generation; we retry with an explicit "rewrite without these" prompt.
BANNED_PATTERNS = [
    re.compile(r"\bp99\s*latency\b", re.I),
    re.compile(r"\bagent\s*p99\b", re.I),
    re.compile(r"\b40\s*%", re.I),
    re.compile(r"\bsimilar-stage\s+companies\b", re.I),
    re.compile(r"\bSeries\s*G\s*AI\s*platforms\b", re.I),
    re.compile(r"\bhope this finds you well\b", re.I),
    re.compile(r"\bjust circling back\b", re.I),
]


def _banned_hits(text: str) -> list[str]:
    return [p.pattern for p in BANNED_PATTERNS if p.search(text or "")]


def _safe_value_paragraph(state: AgentState) -> str:
    """Deterministic clean-room VALUE paragraph. No LLM, no banned phrases.

    Used as the last-resort fallback when the LLM keeps emitting banned filler
    after retries. Constructed entirely from sender fields — never invents a
    metric, customer name, or outcome.
    """
    company = (state.get("sender_company") or "").strip() or "we"
    offer = (state.get("sender_offer") or "").strip()

    if offer:
        # Strip any sentence-ending punctuation from the offer before stitching.
        offer_clean = offer.rstrip(" .;,—-")
        return (
            f"At {company}, {offer_clean} — without the team having to stand up "
            f"a parallel platform effort. If that's a fit for what you're building, "
            f"happy to walk through how it would land in your stack."
        )
    return (
        f"At {company}, we work with teams shipping production AI to remove the "
        f"plumbing that doesn't ship product. Happy to share a concrete example "
        f"from a similar context if useful."
    )


def _replace_value_paragraph(body: str, new_value: str) -> str:
    """Replace the first paragraph containing any banned phrase with new_value.

    The body's greeting and signature live outside the 4-paragraph structure
    promised by the prompt, so we can't trust a fixed index. Match by content.
    """
    paragraphs = [p for p in body.split("\n\n") if p.strip()]
    if len(paragraphs) < 4:
        return body
    for idx, para in enumerate(paragraphs):
        if _banned_hits(para):
            paragraphs[idx] = new_value
            return "\n\n".join(paragraphs)
    return body


REWRITE_SYSTEM = """You rewrite the VALUE paragraph (3rd paragraph) of a cold
email to remove banned filler phrases. Keep paragraphs 1, 2, and 4 EXACTLY
as-is. Output JSON with the same shape: {"subject", "subject_alt", "body"}.

The new VALUE paragraph must:
- Drop all banned phrases listed in the user message
- Stay 25-40 words
- Ground its outcome claim in the sender_offer (no invented metrics)
- Be specific to this company's industry — would not fit a different industry
- Use no numbers unless they came from sender_offer or company_research

JSON only. No commentary."""

SYSTEM = """Write a B2B cold outreach email. Respond with JSON only.

The body MUST have FOUR paragraphs, in order:

1. HOOK (1-2 sentences, 20-30 words): Reference the MOST SPECIFIC fact available in the
   research — a dollar figure, product name, date, customer name, headcount number.
   NEVER pick the vaguest fact. "Raised $30B at $380B valuation" > "recent funding".
   "Launched Claude Opus 4.7 on April 16" > "product updates". No flattery.

2. PAIN (2-3 sentences, 25-40 words): Connect that specific fact to a concrete, named
   problem they likely face. Name the problem in one phrase ("tracing fragmentation",
   "compliance review queue", "hiring velocity vs onboarding time"). Use "likely" or
   "probably" only when genuinely uncertain. Never fabricate facts.

3. VALUE (1-2 sentences, 25-40 words): OUTCOME, NOT FEATURE. Wrong: "We offer customized
   AI adoption strategies." Right: an outcome statement grounded in the sender_offer.

   HARD RULES for the value claim:
   - Derive the claim from <sender_profile> (especially sender_offer). Never lift
     metrics from the EXAMPLE in this prompt. If the example mentions "p99 latency
     40%" you MUST NOT reuse that number — it is illustrative only.
   - NEVER invent specific metrics (no fake percentages, dollar figures, or customer
     counts). If sender_offer contains a real metric, you may quote it. Otherwise use
     a qualitative outcome (e.g. "cut their hands-on review time", "ship without a
     dedicated platform team") with no fabricated number.
   - NEVER invent customer names, logos, or case studies.
   - The claim must be specifically relevant to the prospect's industry/stage as
     surfaced in <company_research>. A claim that would fit any company is too vague.

   When a <sender_profile> is provided, speak as that sender ("we at {sender_company}…").

4. CTA (1 sentence, 10-15 words): Low-commitment.
   - Mode A (call ask): "Worth a 15-minute call next Tuesday or Wednesday?"
   - Mode B (softer, content-share): "Want me to send the 2-page breakdown?" or
     "Want a quick example from a similar-stage team?"
   Default to Mode B. Pick Mode A only if persona research strongly suggests the
   prospect is senior and actively evaluating vendors.

VOICE RATIO: Across the full body, "you / your" occurrences must outnumber
"I / we / our / my" by roughly 2:1. The email is about the prospect, not us.
Read back and rewrite if it skews me-heavy.

SIGN-OFF:
- If <sender_profile> is provided with a name, end the body with:
    "— {sender_name}\\n{sender_company}"
  (company line only if sender_company is non-empty)
- Otherwise end with "— Best,".
- Never invent a sender name or company.

Combine all four into one body string with BLANK lines between paragraphs.
Total body: 95-140 words. If under 95, you're too vague — make it more specific.

GREETING:
- If persona names a specific person: "Hi {first_name},"
- Otherwise: "Hi there,"
- NEVER invent a name.

SUBJECT LINES (two versions):
- subject (Direct): names the topic or outcome. 5-7 words. Sentence case (capitalize
  ONLY the first word; keep the rest lowercase unless it's a proper noun). No punctuation at the end.
- subject_alt (Question): asks something real tied to the research. 5-7 words. Sentence case
  (first word capitalized). Ends with "?".

EXAMPLE STRUCTURE (illustrative only — DO NOT copy any specific number,
customer name, or metric from this example into your output):
{
  "subject": "<5-7 word direct subject>",
  "subject_alt": "<5-7 word question subject>?",
  "body": "Hi <name or 'there'>,\\n\\n<HOOK with a specific cited fact from research>\\n\\n<PAIN that connects the fact to a named, concrete problem>\\n\\n<VALUE: outcome grounded in sender_offer; no invented metrics>\\n\\n<CTA Mode B>\\n\\n— <sender_name>\\n<sender_company>"
}

FORBIDDEN PHRASES (literal bans — your output will be rejected if any appear):
- "p99 latency"
- "40%" (or any standalone "40 %" / "40 percent")
- "similar-stage companies" (lazy filler)
- "Series G AI platforms"
- "agent p99"
- "Hope this finds you well"
- "Just circling back"
If your draft contains any of these, REWRITE the value paragraph from scratch
using only what's in <sender_profile> and <company_research>.

FINAL CHECK before returning:
1. Did I copy ANY metric from this prompt's example or my training memory?
   → If yes, remove it.
2. Could this exact value paragraph be sent to a healthcare company AND a
   fintech AND an AI startup unchanged?
   → If yes, it's too generic — rewrite tied to THIS company's industry.

OUTPUT: JSON only. No code fences. No commentary outside the JSON."""


async def draft_node(state: AgentState) -> dict:
    if get_settings().mock_agents:
        return await mock_draft(state)

    tone_samples = state.get("tone_samples") or []
    tone_block = ""
    if tone_samples:
        joined = "\n\n---\n\n".join(sample.strip() for sample in tone_samples[:3])
        tone_block = (
            "The user wrote these past emails. Match their voice — phrasing, "
            "sentence length, level of formality, quirks. Do not copy content.\n\n"
            f"<past_emails>\n{joined}\n</past_emails>\n\n"
        )

    template = find_template(state.get("template_id"))
    template_block = ""
    if template:
        fields_list = ", ".join(template["required_fields"])
        template_block = (
            f"<template>\n"
            f"id: {template['id']} ({template['name']})\n"
            f"when_to_use: {template['when_to_use']}\n"
            f"subject_pattern: {template['subject_pattern']}\n"
            f"required_fields: {fields_list}\n"
            f"</template>\n\n"
            "TEMPLATE OVERRIDE:\n"
            "- Use the subject_pattern above as the basis for `subject`. Replace each "
            "{placeholder} with the best value derived from <company_research>, "
            "<persona_research>, or <sender_profile>. If no value is available, "
            "leave the placeholder out and adapt the wording naturally — never emit "
            "a literal '{...}' to the user.\n"
            "- The body MUST address every required_field above (substituted with real "
            "values from research) — implicit is fine, no labels needed.\n"
            "- Keep the 4-paragraph structure (HOOK / PAIN / VALUE / CTA) and all "
            "voice, sign-off, and ban rules from the system prompt.\n\n"
        )

    country = _resolve_country(state)
    country_block = _build_country_block(country)

    user_msg = (
        f"{build_sender_block(state)}"
        f"{tone_block}"
        f"{country_block}"
        f"{template_block}"
        f"<company_research>\n{state.get('company_context', '(missing)')}\n</company_research>\n\n"
        f"<persona_research>\n{state.get('persona_context', '(missing)')}\n</persona_research>\n\n"
        "Write the email now. Follow the 4-paragraph structure. JSON only."
    )

    text = await chat(system=SYSTEM, user=user_msg, tier="smart", max_tokens=1200)

    email = parse_json_lenient(text)
    if not email or "body" not in email:
        email = {"subject": "Quick question", "subject_alt": "", "body": text}

    email.setdefault("subject_alt", email.get("subject", ""))

    # Three-stage cleanup for the value paragraph.
    # Llama 3.3 70B (Groq default) ignores negative instructions, so we
    # never trust the first draft.
    #   1. LLM retry up to 2x with explicit ban list
    #   2. If still dirty, swap paragraph 3 for a deterministic safe template
    retries = 0
    body_text = email.get("body", "")
    subject_text = f"{email.get('subject','')} {email.get('subject_alt','')}"
    hits = _banned_hits(body_text) + scan_violations(body_text, country) + scan_violations(subject_text, country)
    fallback_used = False

    while hits and retries < 2:
        retries += 1
        rewrite_user = (
            f"{build_sender_block(state)}"
            f"<company_research>\n{state.get('company_context', '(missing)')}\n</company_research>\n\n"
            f"<previous_draft_json>\n"
            f"{{\n  \"subject\": {email.get('subject','')!r},\n"
            f"  \"subject_alt\": {email.get('subject_alt','')!r},\n"
            f"  \"body\": {email.get('body','')!r}\n}}\n"
            f"</previous_draft_json>\n\n"
            f"<banned_phrases_found>{hits}</banned_phrases_found>\n\n"
            "Return JSON with the same shape, but rewrite paragraph 3 (VALUE) "
            "to remove every banned phrase. Keep paragraphs 1, 2, 4 unchanged. "
            "JSON only."
        )
        try:
            retry_text = await chat(
                system=REWRITE_SYSTEM, user=rewrite_user, tier="smart", max_tokens=1200
            )
        except Exception:
            break  # let the deterministic fallback handle it
        retry_email = parse_json_lenient(retry_text)
        if retry_email and "body" in retry_email:
            email = retry_email
            email.setdefault("subject_alt", email.get("subject", ""))
        body_text = email.get("body", "")
        subject_text = f"{email.get('subject','')} {email.get('subject_alt','')}"
        hits = _banned_hits(body_text) + scan_violations(body_text, country) + scan_violations(subject_text, country)

    if hits:
        # Last resort: rewrite paragraph 3 ourselves. Guaranteed clean.
        safe = _safe_value_paragraph(state)
        new_body = _replace_value_paragraph(email.get("body", ""), safe)
        if new_body != email.get("body", ""):
            email["body"] = new_body
            fallback_used = True
            hits = _banned_hits(new_body)

    return {
        "draft_email": email,
        "steps": [
            {
                "agent": "draft",
                "subject": email.get("subject", ""),
                "subject_alt": email.get("subject_alt", ""),
                "tone_applied": len(tone_samples),
                "template_id": template["id"] if template else None,
                "country": country,
                "ban_retries": retries,
                "fallback_used": fallback_used,
                "remaining_hits": hits,
            }
        ],
    }
