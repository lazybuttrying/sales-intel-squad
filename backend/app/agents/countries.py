"""Country detection and per-country guards for cold-email drafting.

Source of truth for guards: docs/cold-email/template-schema.json → guardsByCountry
Source of truth for legal blocks: app/agents/legal_blocks.py

When guards/legal blocks change, update:
  - docs/cold-email/template-schema.json (spec)
  - docs/cold-email/country-variations.md (human guide)
  - this file (runtime)
  - frontend/lib/countryGuards.ts (UI mirror, if present)
"""

from __future__ import annotations

from typing import Literal, TypedDict

CountryCode = Literal["KR", "US", "JP", "CN", "DE", "UK", "SG"]


class CountryGuard(TypedDict, total=False):
    language: str
    formality: int
    max_body_words: int
    max_body_chars: int
    spam_blocklist: list[str]
    prohibited_topics: list[str]
    must_include: list[str]
    opening_apology: str
    greeting: str
    signoff: str
    legal_basis: str
    subject_prefix_rule: str


GUARDS: dict[str, CountryGuard] = {
    "KR": {
        "language": "ko",
        "formality": 3,
        "max_body_chars": 450,
        "spam_blocklist": ["무료", "100% 보장", "단독", "역대급", "긴급", "빠른 답변 부탁"],
        "must_include": ["unsubscribe_link", "sender_business_info"],
        "subject_prefix_rule": "ad_if_marketing",
        "greeting": "{recipient_full_name} {recipient_title}님 안녕하세요.",
        "signoff": "감사합니다.",
        "legal_basis": "정보통신망법 §50",
    },
    "US": {
        "language": "en",
        "formality": 2,
        "max_body_words": 90,
        "spam_blocklist": [
            "revolutionary", "game-changing", "synergy",
            "leverage", "best-in-class", "ASAP", "!!!",
        ],
        "must_include": ["physical_address", "unsubscribe_link"],
        "greeting": "Hi {recipient_first_name},",
        "signoff": "Best,",
        "legal_basis": "CAN-SPAM Act",
    },
    "JP": {
        "language": "ja",
        "formality": 5,
        "max_body_chars": 600,
        "spam_blocklist": ["特別価格", "限定", "今すぐ", "絶対", "激安"],
        "must_include": ["opening_apology", "sender_full_info", "unsubscribe_link"],
        "opening_apology": "突然のご連絡、誠に失礼いたします。",
        "greeting": "{recipient_company} {recipient_title} {recipient_last_name}様",
        "signoff": "ご多忙のところ恐れ入りますが、ご検討のほどよろしくお願い申し上げます。",
        "legal_basis": "特定電子メール法",
    },
    "CN": {
        "language": "zh-CN",
        "formality": 4,
        "max_body_chars": 350,
        "spam_blocklist": ["免费", "独家", "100%", "保证"],
        "prohibited_topics": ["政治", "香港", "台湾", "新疆", "西藏"],
        "must_include": ["wechat_contact", "unsubscribe_link"],
        "greeting": "尊敬的{recipient_last_name}{recipient_title}:",
        "signoff": "此致\n敬礼!",
        "legal_basis": "PIPL",
    },
    "DE": {
        "language": "de",
        "formality": 5,
        "max_body_words": 140,
        "spam_blocklist": ["revolutionär", "einzigartig", "unschlagbar", "100% garantiert"],
        "must_include": ["impressum", "unsubscribe_link", "lia_basis"],
        "greeting": "Sehr geehrte(r) {recipient_salutation} {recipient_last_name},",
        "signoff": "Mit freundlichen Grüßen,",
        "legal_basis": "DSGVO/GDPR + ePrivacy",
    },
    "UK": {
        "language": "en-GB",
        "formality": 3,
        "max_body_words": 120,
        "spam_blocklist": ["amazing", "huge", "revolutionary", "ASAP", "!!!"],
        "must_include": ["unsubscribe_link", "soft_opt_in_basis"],
        "greeting": "Dear {recipient_salutation} {recipient_last_name},",
        "signoff": "Kind regards,",
        "legal_basis": "UK GDPR + PECR",
    },
    "SG": {
        "language": "en",
        "formality": 3,
        "max_body_words": 100,
        "spam_blocklist": ["lah", "leh", "guaranteed 100%"],
        "prohibited_topics": ["religion", "ethnicity"],
        "must_include": ["unsubscribe_link", "pdpa_notice"],
        "greeting": "Hi {recipient_first_name},",
        "signoff": "Best regards,",
        "legal_basis": "PDPA + Spam Control Act",
    },
}


TLD_TO_COUNTRY: dict[str, str] = {
    ".kr": "KR", ".co.kr": "KR",
    ".jp": "JP", ".co.jp": "JP",
    ".cn": "CN", ".com.cn": "CN",
    ".de": "DE",
    ".uk": "UK", ".co.uk": "UK",
    ".sg": "SG", ".com.sg": "SG",
}


LOCATION_KEYWORDS: dict[str, str] = {
    "korea": "KR", "seoul": "KR", "한국": "KR", "서울": "KR",
    "united states": "US", "usa": "US", "california": "US", "new york": "US",
    "japan": "JP", "tokyo": "JP", "osaka": "JP", "日本": "JP", "東京": "JP",
    "china": "CN", "beijing": "CN", "shanghai": "CN", "shenzhen": "CN", "中国": "CN",
    "germany": "DE", "berlin": "DE", "munich": "DE", "deutschland": "DE",
    "united kingdom": "UK", "england": "UK", "london": "UK", "manchester": "UK",
    "singapore": "SG",
}


def detect_country(
    recipient_email: str | None = None,
    recipient_location: str | None = None,
    recipient_company_url: str | None = None,
    default: str = "US",
) -> str:
    """Detect recipient country code from signals in priority order:

    1. Email domain TLD (most reliable when recipient uses corporate domain)
    2. Company website URL TLD
    3. Location string keywords (LinkedIn location field, etc.)
    4. Fallback to `default`

    Never guesses from names — name-based inference is culturally unreliable.
    """
    for source in (recipient_email, recipient_company_url):
        if not source:
            continue
        lowered = source.lower()
        for tld, country in sorted(TLD_TO_COUNTRY.items(), key=lambda x: -len(x[0])):
            if lowered.endswith(tld):
                return country

    if recipient_location:
        loc = recipient_location.lower()
        for keyword, country in LOCATION_KEYWORDS.items():
            if keyword in loc:
                return country

    return default


def get_guards(country: str) -> CountryGuard:
    return GUARDS.get(country, GUARDS["US"])


def scan_violations(body: str, country: str) -> list[str]:
    """Return the list of blocked phrases found in `body` for the given country.

    Empty list means clean. Caller decides whether to retry, redraft, or block.
    """
    guard = get_guards(country)
    hits: list[str] = []
    lowered = body.lower()
    for phrase in guard.get("spam_blocklist", []):
        if phrase.lower() in lowered:
            hits.append(phrase)
    for topic in guard.get("prohibited_topics", []):
        if topic.lower() in lowered:
            hits.append(f"prohibited_topic:{topic}")
    return hits


INDUSTRY_FORMALITY: dict[str, dict[str, int]] = {
    "SaaS":          {"KR": 3, "US": 2, "JP": 4, "CN": 3, "DE": 4, "UK": 3, "SG": 2},
    "Ecommerce":     {"KR": 3, "US": 2, "JP": 4, "CN": 3, "DE": 3, "UK": 3, "SG": 2},
    "Manufacturing": {"KR": 4, "US": 3, "JP": 5, "CN": 4, "DE": 5, "UK": 4, "SG": 3},
    "PublicSector":  {"KR": 5, "US": 4, "JP": 5, "CN": 5, "DE": 5, "UK": 4, "SG": 4},
    "Finance":       {"KR": 4, "US": 3, "JP": 5, "CN": 4, "DE": 5, "UK": 4, "SG": 3},
    "Healthcare":    {"KR": 4, "US": 3, "JP": 5, "CN": 4, "DE": 5, "UK": 4, "SG": 4},
}


def formality_for(industry: str, country: str) -> int:
    row = INDUSTRY_FORMALITY.get(industry)
    if not row:
        return get_guards(country).get("formality", 3)
    return row.get(country, 3)
