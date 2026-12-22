# AI 도구 사용 기록

이 작품은 사람(저장소 주인)이 아이디어, 업종, 범위를 정하고, 아래 AI 도구가 조사·코드·검증을 나눠 맡아 만들었다. 날짜는 KST.

| 날짜 | 도구 | 맡은 일 |
|---|---|---|
| 2026-12-21~22 | Orca PM 봇 (Orca 멀티 에이전트 IDE의 코디네이터) | 공모전 조건과 공식 배점 정리, 아이디어 후보 비교, 범위(scope)와 데이터 계약(docs/contract.md) 초안 작성, 워커에게 작업 배분과 결과 검토. 업종 3개 선택과 제출 여부는 주인이 정했다. |
| 2026-12-22 | Claude Code 워커: 업종 비교 | 업종 후보 10개의 실제 GenRank 답변(474개)을 받아 업종별 기준 사전을 만들고, 답변 120개를 직접 읽어 표시한 정답과 비교해 정밀도·재현율을 쟀다. 결과: `reports/category-comparison.md`, `verification/labels-v*.json`. |
| 2026-12-22 | Claude Code 워커: 데이터 파이프라인 | 세 업종의 수집·추출·생성·검사 스크립트(`scripts/`), 지난주 결과 수집, 묶임 판정 v2와 표본 재검토(`verification/tie-audit-v2.json`), 화면용 JSON(`public/data/`). |
| 2026-12-22 | Claude Code 워커: 화면 | Next.js 정적 화면(`app/`, `components/`, `lib/`), 초안 만들기, 가짜 데이터(`fixtures/`), og 이미지·sitemap·robots, 브라우저 점검(`e2e/`)과 스크린샷. |
| 2026-12-22 | Claude Code 워커: 합치기·검증 | 데이터 브랜치와 화면 브랜치 합치기, 실제 데이터로 화면 숫자와 JSON 대조, 방법론 버전 표시, 데이터가 없을 때의 빌드, 360px·1280px 흐름 점검. |
| 2026-12-22 | Claude Code 워커: 정리 | README, AGENTS.md, 이 기록, 민감 정보 검사. |

- Claude Code 워커는 모두 Anthropic Claude 모델로 동작했다.
- 기준 설명·초안 문장(`scripts/criteria.mjs`)과 화면 문구는 AI가 쓰고 주인이 정한 범위 안에서 다듬었다.
- 화면용 JSON 생성과 화면 실행 중에는 생성형 AI를 부르지 않는다. 수치와 인용은 모두 저장된 GenRank 답변에서 규칙으로 계산한다.
