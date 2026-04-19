"""12 cold-email templates mirrored from docs/cold-email/template-schema.json.

Source of truth: docs/cold-email/template-schema.json
Frontend mirror: frontend/lib/coldEmailTemplates.ts

When templates change, update all three.
"""

from __future__ import annotations

from typing import TypedDict


class Template(TypedDict):
    id: str
    name: str
    when_to_use: str
    subject_pattern: str
    required_fields: list[str]


TEMPLATES: dict[str, Template] = {
    "S1xF1": {
        "id": "S1xF1",
        "name": "Sales × Quick Question",
        "when_to_use": "담당자·의사결정권자 미확인 단계",
        "subject_pattern": "짧은 질문 하나",
        "required_fields": ["decision_area"],
    },
    "S1xF2": {
        "id": "S1xF2",
        "name": "Sales × Bottom-Up",
        "when_to_use": "임원 직접 접근 어려운 경우, 실무자 경유",
        "subject_pattern": "{decision_area} 담당자 추천 부탁드립니다",
        "required_fields": ["decision_area", "recipient_role_observed", "similar_customer", "solution_outcome"],
    },
    "S1xF3": {
        "id": "S1xF3",
        "name": "Sales × PAS",
        "when_to_use": "상대의 페인포인트가 명확하게 조사되었을 때",
        "subject_pattern": "{recipient_company} {pain_topic} 관련",
        "required_fields": ["pain_topic", "industry", "pain_description", "loss_metric", "similar_customer", "solution_name", "quant_result"],
    },
    "S1xF4": {
        "id": "S1xF4",
        "name": "Sales × AIDA",
        "when_to_use": "데이터·ROI에 민감한 B2B 의사결정자",
        "subject_pattern": "{industry} {metric_name} 평균 대비 {gap_percent}% 차이",
        "required_fields": ["industry", "metric_name", "gap_percent", "benchmark_source", "similar_customer", "before_metric", "after_metric"],
    },
    "S1xF5": {
        "id": "S1xF5",
        "name": "Sales × Direct",
        "when_to_use": "시간 없는 C-level·임원",
        "subject_pattern": "15분 요청",
        "required_fields": ["specific_challenge", "similar_customer", "result_summary"],
    },
    "S2xF4": {
        "id": "S2xF4",
        "name": "Partnership × AIDA",
        "when_to_use": "데이터 기반 번들 제안",
        "subject_pattern": "공통 고객 {overlap_count}개사 — 공동 솔루션 제안",
        "required_fields": ["overlap_count", "shared_pain", "our_solution", "their_solution"],
    },
    "S2xF5": {
        "id": "S2xF5",
        "name": "Partnership × Direct",
        "when_to_use": "공동 캠페인·번들 제안 명확할 때",
        "subject_pattern": "{sender_company} × {recipient_company} 공동 캠페인 제안",
        "required_fields": ["our_asset", "their_asset", "overlap_evidence", "proposal_type", "our_benefit", "their_benefit"],
    },
    "S2xF7": {
        "id": "S2xF7",
        "name": "Partnership × Value-First",
        "when_to_use": "장기 관계 구축 단계, 선제적 신뢰 쌓기",
        "subject_pattern": "{recipient_company} 팀에 도움될 것 같아 공유드립니다",
        "required_fields": ["their_focus_area", "asset_title", "asset_link"],
    },
    "S3xF1": {
        "id": "S3xF1",
        "name": "Networking × Quick Question",
        "when_to_use": "커피챗 요청",
        "subject_pattern": "{shared_context} 관련 20분 조언 구합니다",
        "required_fields": ["shared_context", "their_recent_artifact", "specific_insight", "my_context"],
    },
    "S3xF2": {
        "id": "S3xF2",
        "name": "Networking × Warm Intro",
        "when_to_use": "공통 지인 소개 경유",
        "subject_pattern": "{shared_contact}님 소개로 연락드립니다",
        "required_fields": ["shared_contact", "expertise_area", "my_context", "specific_question"],
    },
    "S3xF5": {
        "id": "S3xF5",
        "name": "Networking × Direct (Referral)",
        "when_to_use": "레퍼럴·직접 지원 전 질문",
        "subject_pattern": "{recipient_company} {job_title} 지원 전 질문 드립니다",
        "required_fields": ["job_title", "my_core_experience", "jd_match_points", "resume_link"],
    },
    "S4xF4": {
        "id": "S4xF4",
        "name": "Content × AIDA (Report)",
        "when_to_use": "리포트·백서 배포",
        "subject_pattern": "{industry} 2026 벤치마크: {key_number}",
        "required_fields": ["industry", "key_number", "sample_size", "top_quartile_pattern", "report_link"],
    },
    "S4xF6": {
        "id": "S4xF6",
        "name": "Content × Before/After",
        "when_to_use": "뉴스레터·블로그 유입",
        "subject_pattern": "{metric_name} {before_value} → {after_value}로 바꾼 {n} 가지 실험",
        "required_fields": ["metric_name", "before_value", "after_value", "n", "read_time_min", "article_link"],
    },
    "S4xF7": {
        "id": "S4xF7",
        "name": "Content × Value-First (Event)",
        "when_to_use": "비공개 이벤트·라운드테이블 초대",
        "subject_pattern": "{event_date} {topic} 라운드테이블 초대",
        "required_fields": ["event_date", "topic", "target_audience", "social_proof_attendees", "rsvp_link"],
    },
}


def find_template(template_id: str | None) -> Template | None:
    if not template_id:
        return None
    return TEMPLATES.get(template_id)
