/**
 * 12 cold-email templates loaded from docs/cold-email/template-schema.json.
 * Kept in TypeScript so the UI doesn't need a fetch — the schema is small and
 * stable. Keep this file in sync with template-schema.json when templates change.
 */

export type SituationCode = "S1" | "S2" | "S3" | "S4";
export type StructureCode = "F1" | "F2" | "F3" | "F4" | "F5" | "F6" | "F7";

export type Template = {
  id: string;            // e.g. "S1xF3"
  situation: SituationCode;
  structure: StructureCode;
  name: string;          // e.g. "Sales × PAS"
  whenToUse: string;
  subjectPattern: string;
  requiredFields: string[];
};

export const SITUATIONS: { code: SituationCode; label: string; helper: string }[] = [
  { code: "S1", label: "Sales", helper: "제품·서비스 영업" },
  { code: "S2", label: "Partnership", helper: "공동 캠페인·번들" },
  { code: "S3", label: "Networking", helper: "커피챗·레퍼럴" },
  { code: "S4", label: "Content", helper: "리포트·이벤트 배포" },
];

export const STRUCTURES: {
  code: StructureCode;
  label: string;
  helper: string;       // matches the user's Q2 wording
}[] = [
  { code: "F1", label: "Quick Question",  helper: "거의 없음 — 빠른 질문" },
  { code: "F2", label: "Third-Party",     helper: "담당자 모름 — 제3자" },
  { code: "F3", label: "PAS",             helper: "페인 명확" },
  { code: "F4", label: "AIDA",            helper: "ROI·데이터 민감" },
  { code: "F5", label: "Direct",          helper: "C-level·시간 없음" },
  { code: "F6", label: "Before/After",    helper: "체험·스토리 필요" },
  { code: "F7", label: "Value-First",     helper: "신뢰 구축 단계" },
];

export const TEMPLATES: Template[] = [
  {
    id: "S1xF1",
    situation: "S1",
    structure: "F1",
    name: "Sales × Quick Question",
    whenToUse: "담당자·의사결정권자 미확인 단계",
    subjectPattern: "짧은 질문 하나",
    requiredFields: ["decision_area"],
  },
  {
    id: "S1xF2",
    situation: "S1",
    structure: "F2",
    name: "Sales × Bottom-Up",
    whenToUse: "임원 직접 접근 어려운 경우, 실무자 경유",
    subjectPattern: "{decision_area} 담당자 추천 부탁드립니다",
    requiredFields: ["decision_area", "recipient_role_observed", "similar_customer", "solution_outcome"],
  },
  {
    id: "S1xF3",
    situation: "S1",
    structure: "F3",
    name: "Sales × PAS",
    whenToUse: "상대의 페인포인트가 명확하게 조사되었을 때",
    subjectPattern: "{recipient_company} {pain_topic} 관련",
    requiredFields: ["pain_topic", "industry", "pain_description", "loss_metric", "similar_customer", "solution_name", "quant_result"],
  },
  {
    id: "S1xF4",
    situation: "S1",
    structure: "F4",
    name: "Sales × AIDA",
    whenToUse: "데이터·ROI에 민감한 B2B 의사결정자",
    subjectPattern: "{industry} {metric_name} 평균 대비 {gap_percent}% 차이",
    requiredFields: ["industry", "metric_name", "gap_percent", "benchmark_source", "similar_customer", "before_metric", "after_metric"],
  },
  {
    id: "S1xF5",
    situation: "S1",
    structure: "F5",
    name: "Sales × Direct",
    whenToUse: "시간 없는 C-level·임원",
    subjectPattern: "15분 요청",
    requiredFields: ["specific_challenge", "similar_customer", "result_summary"],
  },
  {
    id: "S2xF4",
    situation: "S2",
    structure: "F4",
    name: "Partnership × AIDA",
    whenToUse: "데이터 기반 번들 제안",
    subjectPattern: "공통 고객 {overlap_count}개사 — 공동 솔루션 제안",
    requiredFields: ["overlap_count", "shared_pain", "our_solution", "their_solution"],
  },
  {
    id: "S2xF5",
    situation: "S2",
    structure: "F5",
    name: "Partnership × Direct",
    whenToUse: "공동 캠페인·번들 제안 명확할 때",
    subjectPattern: "{sender_company} × {recipient_company} 공동 캠페인 제안",
    requiredFields: ["our_asset", "their_asset", "overlap_evidence", "proposal_type", "our_benefit", "their_benefit"],
  },
  {
    id: "S2xF7",
    situation: "S2",
    structure: "F7",
    name: "Partnership × Value-First",
    whenToUse: "장기 관계 구축 단계, 선제적 신뢰 쌓기",
    subjectPattern: "{recipient_company} 팀에 도움될 것 같아 공유드립니다",
    requiredFields: ["their_focus_area", "asset_title", "asset_link"],
  },
  {
    id: "S3xF1",
    situation: "S3",
    structure: "F1",
    name: "Networking × Quick Question",
    whenToUse: "커피챗 요청",
    subjectPattern: "{shared_context} 관련 20분 조언 구합니다",
    requiredFields: ["shared_context", "their_recent_artifact", "specific_insight", "my_context"],
  },
  {
    id: "S3xF2",
    situation: "S3",
    structure: "F2",
    name: "Networking × Warm Intro",
    whenToUse: "공통 지인 소개 경유",
    subjectPattern: "{shared_contact}님 소개로 연락드립니다",
    requiredFields: ["shared_contact", "expertise_area", "my_context", "specific_question"],
  },
  {
    id: "S3xF5",
    situation: "S3",
    structure: "F5",
    name: "Networking × Direct (Referral)",
    whenToUse: "레퍼럴·직접 지원 전 질문",
    subjectPattern: "{recipient_company} {job_title} 지원 전 질문 드립니다",
    requiredFields: ["job_title", "my_core_experience", "jd_match_points", "resume_link"],
  },
  {
    id: "S4xF4",
    situation: "S4",
    structure: "F4",
    name: "Content × AIDA (Report)",
    whenToUse: "리포트·백서 배포",
    subjectPattern: "{industry} 2026 벤치마크: {key_number}",
    requiredFields: ["industry", "key_number", "sample_size", "top_quartile_pattern", "report_link"],
  },
  {
    id: "S4xF6",
    situation: "S4",
    structure: "F6",
    name: "Content × Before/After",
    whenToUse: "뉴스레터·블로그 유입",
    subjectPattern: "{metric_name} {before_value} → {after_value}로 바꾼 {n} 가지 실험",
    requiredFields: ["metric_name", "before_value", "after_value", "n", "read_time_min", "article_link"],
  },
  {
    id: "S4xF7",
    situation: "S4",
    structure: "F7",
    name: "Content × Value-First (Event)",
    whenToUse: "비공개 이벤트·라운드테이블 초대",
    subjectPattern: "{event_date} {topic} 라운드테이블 초대",
    requiredFields: ["event_date", "topic", "target_audience", "social_proof_attendees", "rsvp_link"],
  },
];

export function findTemplate(s: SituationCode, f: StructureCode): Template | null {
  return TEMPLATES.find((t) => t.situation === s && t.structure === f) ?? null;
}

export function structuresAvailableFor(s: SituationCode): Set<StructureCode> {
  return new Set(TEMPLATES.filter((t) => t.situation === s).map((t) => t.structure));
}
