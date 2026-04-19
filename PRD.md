# Sales Intel Squad — PRD

AI Agent Olympics Milan 2026 (Vultr Track) 제출작.
Draft v0.1 · 2026-04-18

---

## 1. 한 줄 요약

SDR 한 명이 리드 1명당 쓰던 **30분 리서치 + 개인화 이메일 작성**을, 멀티 에이전트가 **30초**에 자율 수행하는 웹 앱.

## 2. 문제 (Why now)

- B2B 영업팀에서 SDR(Sales Development Rep)은 리드 1명당 평균 **20~40분**을 회사 조사, 최근 뉴스 스캔, 개인화 이메일 초안에 씀
- 반복적이지만 **고정 템플릿이 안 먹힘** — 회사마다 맥락이 달라서 LLM 단발 프롬프트로도 품질이 낮음
- 현재 툴(Apollo, Outreach, HubSpot)은 데이터만 주고, **reasoning/판단**은 여전히 사람 몫
- 결과: SDR의 응답률은 여전히 1~3%, 번아웃 심각

## 3. 타겟 사용자

**Primary**: B2B SaaS 스타트업의 SDR / Account Executive
**Secondary**: Growth 마케터, Founder-led Sales

## 4. 솔루션 개요

사용자가 **LinkedIn 프로필 URL 또는 회사 도메인** 하나만 입력하면:

1. 4개 전문 에이전트가 병렬/순차로 자율 리서치 수행
2. 실시간으로 "agent thinking" 과정을 UI에 스트리밍
3. 60초 내에 개인화 이메일 + 3단계 후속 시퀀스 + CRM sync-ready JSON 출력

**차별점**: 단순 프롬프트 체인이 아니라, 에이전트들이 **실패 시 경로 재계획**(replanning) — 예: LinkedIn이 비공개면 Crunchbase/공식 블로그로 폴백.

## 5. 주요 사용자 여정

```
[입력] 리드 URL 붙여넣기
   ↓
[Planner] "이 리드는 Series B SaaS 창업자. 제품 블로그 + 채용 공고 우선 조사"
   ↓ (3개 agent 병렬 실행)
[Research] 웹에서 최근 3개월 활동/뉴스 수집
[Enrich]   회사 규모/투자/기술 스택 수집
[Persona]  LinkedIn 경력·관심사·게시물 분석
   ↓
[Planner 재평가] "결과 신뢰도 OK. Draft 단계로"
   ↓
[Draft] 120자 후크 + 200자 본문 + CTA 생성
[Sequencer] Day 0 / Day 3 / Day 7 후속 3통 작성
   ↓
[출력] Markdown 이메일 + JSON(CRM 포맷) + 근거 링크 리스트
```

## 6. 에이전트 아키텍처

| Agent | 역할 | 핵심 툴 |
|-------|------|--------|
| **Planner** | 전체 계획 + 진행 재평가 + 실패 시 replanning | LangGraph state machine |
| **Research** | 공개 웹 리서치 (뉴스, 블로그, 공지) | Tavily/Serper search API |
| **Enrich** | 회사 메타데이터 (규모, 투자, 기술 스택) | Clearbit mock + BuiltWith 페이지 스크랩 |
| **Persona** | 개인 프로필 분석 (LinkedIn, Twitter/X) | 공개 페이지 스크랩 + LLM 요약 |
| **Draft** | 톤/구조 맞춘 이메일 초안 | Claude Sonnet 4.6 |
| **Sequencer** | 3단계 follow-up 시퀀스 | Claude (few-shot 템플릿) |

**오케스트레이션**: LangGraph — 각 노드는 에이전트, 엣지는 조건부 이동. Planner가 state를 평가해서 재시도/폴백 결정.

## 7. 기술 스택

**Backend** (Vultr VM 배포):
- Python 3.12 + FastAPI
- LangGraph (agent orchestration)
- Anthropic Claude Sonnet 4.6 (main LLM)
- Tavily Search API (웹 검색)
- Playwright (동적 페이지 스크래핑, 필요 시)

**Data** (Vultr):
- Managed PostgreSQL + pgvector (과거 리드 임베딩, 중복 검출)
- Redis (agent state 캐시, 웹소켓 pub/sub)
- Object Storage (demo asset)

**Frontend**:
- Next.js 15 (App Router) + React 19
- shadcn/ui + Tailwind
- SSE/WebSocket으로 agent step 실시간 스트리밍

**Deploy** (분리 배포 확정):
- **Backend**: Vultr VM — Docker Compose (api + worker + redis + postgres)
- **Frontend**: Vercel — Next.js, 환경변수로 Vultr API 엔드포인트 주입
- **도메인**: Vultr VM IP 또는 서브도메인(api.*) + Vercel 기본 도메인
- **CORS**: FastAPI에서 Vercel 도메인 허용

## 8. 데이터 모델 (핵심만)

```sql
lead(id, url, company_domain, enriched_json, created_at)
research_step(lead_id, agent_name, input, output, duration_ms, status)
email_draft(lead_id, subject, body, sequence_step, sent)
embeddings(lead_id, vector) -- pgvector, 유사 리드 재활용
```

## 9. MVP 범위 (D1~D5)

필수:
- [ ] LinkedIn URL → 에이전트 4개 순차 실행 → 이메일 1통 생성
- [ ] agent step 실시간 UI 표시
- [ ] Vultr VM 배포 + 공개 URL
- [ ] 영어 한 가지 톤만 지원

Stretch (D6~D7, 시간 남으면):
- [ ] 3단계 follow-up sequence
- [ ] pgvector 기반 유사 리드 탐색
- [ ] CRM export (HubSpot JSON 포맷)
- [ ] 다국어 톤 (한/영)
- [ ] MCP 툴로 노출 (Claude에서 직접 호출)

**명시적으로 안 할 것**:
- 실제 CRM 연동 (OAuth 과하고 데모에 안 중요)
- 로그인/멀티테넌시
- 이메일 실제 발송

## 10. 성공 지표 (심사위원 설득용)

| 지표 | 목표 |
|------|------|
| 리드 URL → 이메일 생성 | < 60초 |
| 수동 대비 시간 절감 | 30분 → 30초 (60배) |
| 에이전트 자율 재계획 | 데모에서 최소 1회 시연 |
| 데모 URL 업타임 | 심사 기간 내내 live |

## 11. 데모 영상 스크립트 (60초)

```
0:00–0:05  "SDR spends 30 minutes per lead. We do it in 30 seconds."
0:05–0:10  UI: LinkedIn URL 붙여넣기 → 클릭
0:10–0:35  4개 agent 카드가 실시간으로 activate:
           · Research: "3개 최근 블로그 발견"
           · Enrich: "Series B, 120명, Python 스택"
           · Persona: "최근 채용 포스팅: Platform Engineer"
           · Planner: "Pain point 감지: hiring bottleneck — draft 단계로"
0:35–0:55  완성된 이메일 본문 + 3단계 시퀀스 + CRM JSON 뷰
0:55–1:00  "Built on Vultr. Multi-agent autonomy, not prompts."
```

## 12. 리스크 & 완화

| 리스크 | 완화 |
|--------|------|
| LinkedIn 스크래핑 차단 | 공개 프로필만, user-agent 로테이션, 실패 시 폴백 경로 |
| Vultr 배포 첫 경험 | D1에 미리 "Hello World" 배포 끝내기 |
| LLM 비용 초과 | Claude Haiku 4.5로 Research/Enrich 처리, Sonnet은 Draft만 |
| 에이전트 무한 루프 | Planner에 max_steps=10 하드 제한 |

## 13. 팀 구성

- **솔로 확정**
- 프론트 최소화 전략: shadcn 기본 컴포넌트 + 1페이지 SPA로 제한
- 시간 예산 분배: 백엔드/에이전트 70%, 프론트 20%, 배포·데모 10%

## 14. 제출 체크리스트

- [ ] GitHub public repo (README에 아키텍처 다이어그램 + `Why Vultr` 섹션)
- [ ] Vultr VM에 배포된 공개 URL
- [ ] 60초 데모 영상 (YouTube unlisted)
- [ ] lablab.ai 프로젝트 페이지 작성
- [ ] 아키텍처 1-pager PDF

---

## 결정 로그 (2026-04-18)

1. ✅ **솔로 진행**
2. ✅ **Claude API: 현재 플랜 유지** (기존 구독 사용, 추가 크레딧 구매 없이 시작)
3. ✅ **Vultr 사용** — 본 대회 크레딧 신청 대상, Vultr Awards 트랙 노림
4. ✅ **Frontend 분리 배포**: Vercel(Next.js) ↔ Vultr VM(FastAPI)

## Open Questions (남은 결정)

- 한 가지만 남음: 도메인 구입할지 vs Vultr VM IP + Vercel 기본 도메인 그대로 쓸지
