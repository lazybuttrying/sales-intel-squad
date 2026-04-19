/**
 * Country guards mirrored from backend/app/agents/countries.py and
 * docs/cold-email/template-schema.json → guardsByCountry.
 *
 * Kept in TypeScript so the UI can preview country-specific tone without a
 * round-trip. Keep this file in sync with the Python module when guards change.
 */

export type CountryCode = "KR" | "US" | "JP" | "CN" | "DE" | "UK" | "SG";

export type CountryGuard = {
  language: string;
  formality: 1 | 2 | 3 | 4 | 5;
  maxBodyWords?: number;
  maxBodyChars?: number;
  spamBlocklist: string[];
  prohibitedTopics?: string[];
  mustInclude: string[];
  openingApology?: string;
  greeting: string;
  signoff: string;
  legalBasis: string;
  subjectPrefixRule?: "ad_if_marketing";
};

export const COUNTRY_GUARDS: Record<CountryCode, CountryGuard> = {
  KR: {
    language: "ko",
    formality: 3,
    maxBodyChars: 450,
    spamBlocklist: ["무료", "100% 보장", "단독", "역대급", "긴급", "빠른 답변 부탁"],
    mustInclude: ["unsubscribe_link", "sender_business_info"],
    subjectPrefixRule: "ad_if_marketing",
    greeting: "{recipient_full_name} {recipient_title}님 안녕하세요.",
    signoff: "감사합니다.",
    legalBasis: "정보통신망법 §50",
  },
  US: {
    language: "en",
    formality: 2,
    maxBodyWords: 90,
    spamBlocklist: [
      "revolutionary",
      "game-changing",
      "synergy",
      "leverage",
      "best-in-class",
      "ASAP",
      "!!!",
    ],
    mustInclude: ["physical_address", "unsubscribe_link"],
    greeting: "Hi {recipient_first_name},",
    signoff: "Best,",
    legalBasis: "CAN-SPAM Act",
  },
  JP: {
    language: "ja",
    formality: 5,
    maxBodyChars: 600,
    spamBlocklist: ["特別価格", "限定", "今すぐ", "絶対", "激安"],
    mustInclude: ["opening_apology", "sender_full_info", "unsubscribe_link"],
    openingApology: "突然のご連絡、誠に失礼いたします。",
    greeting: "{recipient_company} {recipient_title} {recipient_last_name}様",
    signoff: "ご多忙のところ恐れ入りますが、ご検討のほどよろしくお願い申し上げます。",
    legalBasis: "特定電子メール法",
  },
  CN: {
    language: "zh-CN",
    formality: 4,
    maxBodyChars: 350,
    spamBlocklist: ["免费", "独家", "100%", "保证"],
    prohibitedTopics: ["政治", "香港", "台湾", "新疆", "西藏"],
    mustInclude: ["wechat_contact", "unsubscribe_link"],
    greeting: "尊敬的{recipient_last_name}{recipient_title}:",
    signoff: "此致\n敬礼!",
    legalBasis: "PIPL",
  },
  DE: {
    language: "de",
    formality: 5,
    maxBodyWords: 140,
    spamBlocklist: ["revolutionär", "einzigartig", "unschlagbar", "100% garantiert"],
    mustInclude: ["impressum", "unsubscribe_link", "lia_basis"],
    greeting: "Sehr geehrte(r) {recipient_salutation} {recipient_last_name},",
    signoff: "Mit freundlichen Grüßen,",
    legalBasis: "DSGVO/GDPR + ePrivacy",
  },
  UK: {
    language: "en-GB",
    formality: 3,
    maxBodyWords: 120,
    spamBlocklist: ["amazing", "huge", "revolutionary", "ASAP", "!!!"],
    mustInclude: ["unsubscribe_link", "soft_opt_in_basis"],
    greeting: "Dear {recipient_salutation} {recipient_last_name},",
    signoff: "Kind regards,",
    legalBasis: "UK GDPR + PECR",
  },
  SG: {
    language: "en",
    formality: 3,
    maxBodyWords: 100,
    spamBlocklist: ["lah", "leh", "guaranteed 100%"],
    prohibitedTopics: ["religion", "ethnicity"],
    mustInclude: ["unsubscribe_link", "pdpa_notice"],
    greeting: "Hi {recipient_first_name},",
    signoff: "Best regards,",
    legalBasis: "PDPA + Spam Control Act",
  },
};

export type IndustryCode =
  | "SaaS"
  | "Ecommerce"
  | "Manufacturing"
  | "PublicSector"
  | "Finance"
  | "Healthcare";

export const INDUSTRY_FORMALITY: Record<IndustryCode, Record<CountryCode, number>> = {
  SaaS:          { KR: 3, US: 2, JP: 4, CN: 3, DE: 4, UK: 3, SG: 2 },
  Ecommerce:     { KR: 3, US: 2, JP: 4, CN: 3, DE: 3, UK: 3, SG: 2 },
  Manufacturing: { KR: 4, US: 3, JP: 5, CN: 4, DE: 5, UK: 4, SG: 3 },
  PublicSector:  { KR: 5, US: 4, JP: 5, CN: 5, DE: 5, UK: 4, SG: 4 },
  Finance:       { KR: 4, US: 3, JP: 5, CN: 4, DE: 5, UK: 4, SG: 3 },
  Healthcare:    { KR: 4, US: 3, JP: 5, CN: 4, DE: 5, UK: 4, SG: 4 },
};

export type SendWindow = {
  days: string[];
  hoursLocal: string;
  avoid: string[];
};

export const SEND_WINDOWS: Record<CountryCode, SendWindow> = {
  KR: { days: ["Tue", "Wed", "Thu"], hoursLocal: "09:30-11:00", avoid: ["Fri PM", "holidays ±7d"] },
  US: { days: ["Tue", "Wed", "Thu"], hoursLocal: "10:00-11:00", avoid: ["Fri PM", "Thanksgiving week", "12/20-1/2"] },
  JP: { days: ["Tue", "Wed", "Thu"], hoursLocal: "10:00-11:30", avoid: ["Fri PM", "GW", "Obon", "12/28-1/5"] },
  CN: { days: ["Tue", "Wed", "Thu"], hoursLocal: "09:30-11:00, 14:00-16:00", avoid: ["Spring Festival ±14d", "Golden Week", "lunch 12:00-13:30"] },
  DE: { days: ["Tue", "Wed"],        hoursLocal: "09:00-10:30", avoid: ["Fri PM", "August", "12/23-1/6"] },
  UK: { days: ["Tue", "Wed", "Thu"], hoursLocal: "10:00-11:00", avoid: ["Fri PM", "Bank Holidays", "Xmas-Boxing Day"] },
  SG: { days: ["Tue", "Wed", "Thu"], hoursLocal: "09:30-11:00", avoid: ["Fri PM", "Chinese New Year", "Hari Raya"] },
};

export const CTA_BY_COUNTRY: Record<CountryCode, { modeA: string; modeB: string }> = {
  KR: {
    modeA: "화요일 오전 or 목요일 오후, 15분 통화 가능하실까요?",
    modeB: "1페이지 요약 보내드려도 괜찮으실까요?",
  },
  US: {
    modeA: "Worth 15 min next Tue or Thu?",
    modeB: "Want me to send the 2-page breakdown?",
  },
  JP: {
    modeA: "来週火曜か木曜、15分ほどお時間いただけますでしょうか。",
    modeB: "資料をお送りしてもよろしいでしょうか。",
  },
  CN: {
    modeA: "下周二或周四15分钟电话，您方便吗?",
    modeB: "需要我把详细方案发您参考吗?",
  },
  DE: {
    modeA: "Hätten Sie nächste Woche 15 Minuten Zeit für ein kurzes Gespräch?",
    modeB: "Darf ich Ihnen die Zusammenfassung (1 Seite) zusenden?",
  },
  UK: {
    modeA: "Would you be open to a brief 15-min chat next week?",
    modeB: "Happy to share a short summary if that's useful.",
  },
  SG: {
    modeA: "Would 15 min next Tue or Thu work?",
    modeB: "Can I send you the one-pager?",
  },
};

const TLD_TO_COUNTRY: Array<[string, CountryCode]> = [
  [".co.kr", "KR"], [".kr", "KR"],
  [".co.jp", "JP"], [".jp", "JP"],
  [".com.cn", "CN"], [".cn", "CN"],
  [".de", "DE"],
  [".co.uk", "UK"], [".uk", "UK"],
  [".com.sg", "SG"], [".sg", "SG"],
];

const LOCATION_KEYWORDS: Array<[string, CountryCode]> = [
  ["korea", "KR"], ["seoul", "KR"], ["한국", "KR"], ["서울", "KR"],
  ["united states", "US"], ["usa", "US"], ["california", "US"], ["new york", "US"],
  ["japan", "JP"], ["tokyo", "JP"], ["osaka", "JP"], ["日本", "JP"],
  ["china", "CN"], ["beijing", "CN"], ["shanghai", "CN"], ["shenzhen", "CN"],
  ["germany", "DE"], ["berlin", "DE"], ["munich", "DE"], ["deutschland", "DE"],
  ["united kingdom", "UK"], ["england", "UK"], ["london", "UK"],
  ["singapore", "SG"],
];

/**
 * Detect recipient country from email TLD → company URL → location string.
 * Name-based inference is intentionally avoided.
 */
export function detectCountry(args: {
  recipientEmail?: string;
  recipientCompanyUrl?: string;
  recipientLocation?: string;
  fallback?: CountryCode;
}): CountryCode {
  const fallback = args.fallback ?? "US";
  for (const src of [args.recipientEmail, args.recipientCompanyUrl]) {
    if (!src) continue;
    const lowered = src.toLowerCase();
    for (const [tld, code] of TLD_TO_COUNTRY) {
      if (lowered.endsWith(tld)) return code;
    }
  }
  if (args.recipientLocation) {
    const loc = args.recipientLocation.toLowerCase();
    for (const [kw, code] of LOCATION_KEYWORDS) {
      if (loc.includes(kw)) return code;
    }
  }
  return fallback;
}

export function scanViolations(text: string, country: CountryCode): string[] {
  const guard = COUNTRY_GUARDS[country];
  const lowered = text.toLowerCase();
  const hits: string[] = [];
  for (const phrase of guard.spamBlocklist) {
    if (lowered.includes(phrase.toLowerCase())) hits.push(phrase);
  }
  for (const topic of guard.prohibitedTopics ?? []) {
    if (lowered.includes(topic.toLowerCase())) hits.push(`prohibited_topic:${topic}`);
  }
  return hits;
}

export function formalityFor(industry: IndustryCode, country: CountryCode): number {
  return INDUSTRY_FORMALITY[industry]?.[country] ?? COUNTRY_GUARDS[country].formality;
}
