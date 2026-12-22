# 데이터 계약 v2 (2026-12-22)

v1(2026-12-23 주인 확정 업종 기준)에서 바뀐 점:
- criteria[]에 `tied_answers`(묶인 답변 수)와 `draft`(문장 틀과 빈칸)를 더했다. `draft_sentence`는 없앴다.
- evidence 규칙을 정했다(아래 "근거 문장 규칙").
- index.json에 `refresh`(갱신 상태)를 더했다.

업종: products-pets-toys(반려동물 장난감), products-home-storage(수납·정리), products-fashion-luggage(캐리어).
데이터 쪽이 `public/data/` 아래 JSON을 만들고, 화면 쪽은 이 파일만 읽는다. 화면은 숫자를 새로 계산하지 않는다(체크한 기준으로 초안 문장을 합치는 것만 한다). 방문자 브라우저는 GenRank API를 부르지 않는다.

## GenRank 링크 형식
- 카테고리 https://www.genrank.com/ko-kr/c/{key}
- 브랜드 https://www.genrank.com/ko-kr/e/{slug} (slug는 URL 인코딩)
- 질문 https://www.genrank.com/ko-kr/q/{slug}

## public/data/index.json
{
  "generated_at": "ISO",
  "week_start": "YYYY-MM-DD",
  "methodology_version": "7.2",
  "refresh": { "measured_week": "YYYY-MM-DD", "checked_at": "ISO", "status": "ok" | "stale" },
  "categories": [
    { "key", "name", "questions": n, "answers": n, "criteria_count": n, "gap_count": n, "genrank_url" }
  ]
}

## public/data/{key}.json
{
  "key", "name", "genrank_url",
  "week_start", "previous_week": "YYYY-MM-DD" | null,
  "methodology_version",
  "previous_methodology_version": string | null,   // 2026-12-23 추가: 지난주와 방법론이 다르면 화면에 함께 적는다
  "answers_total": n,
  "models": [ { "model_id", "name", "answers": n } ],
  "thresholds": { "min_share": 0.2, "max_tied_share": 0.5, "note": "화면에 그대로 보여 줄 한 문장" },
  "criteria": [
    {
      "id": "swallow",                 // 영문 소문자와 - 만, 주소에 쓴다
      "name": "삼킴·파손 안전",
      "summary": "한 문장 설명",
      "answers": n, "share": 0.75,
      "previous_answers": n | null,
      "tied_answers": n,               // 기준을 언급한 답변 중 브랜드·제품과 묶인 답변 수 (answers 이하)
      "tied_share": 0.33,              // tied_answers / answers
      "gap": true,                     // 빈 기준 후보
      "by_model": [ { "model_id", "answers": n, "of": n } ],
      "brands": [ { "slug", "name", "answers": n, "genrank_url" } ],   // 최대 5개
      "evidence": [ { "model_id", "question_slug", "question_text", "sentence", "genrank_url", "source_url": string | null } ],  // 최대 3개, 문장 120자 이하
      "price_examples": [ { "model_id", "question_slug", "text", "genrank_url" } ],  // 최대 3개, 없으면 []
      "draft": {                       // 셀러가 이 기준을 체크했을 때 쓸 문장 틀
        "template": "{material} 소재에 {drain} 구조를 더해 ...습니다.",
        "slots": [ { "id": "material", "label": "소재", "placeholder": "예: STS304 스테인리스", "required": true } ]
      }
    }
  ],
  "findings": [ { "title", "body", "evidence": [ 위 evidence와 같은 모양 ] } ]  // 이 서비스가 아니면 몰랐을 발견, 1~3개
}

## index.json refresh
- `measured_week`: 지금 싣고 있는 데이터의 측정 주. `week_start`와 같다.
- `checked_at`: 새 측정 주를 마지막으로 확인한 시각.
- `status`: `ok`는 최신 측정 주를 싣고 있음. `stale`은 새 측정 주가 나왔지만 받기나 검사에 실패해 지난 데이터를 그대로 두었음. 화면은 stale이면 "최신 주를 아직 반영하지 못했다"고 알린다.

## draft 규칙
- template에는 상품명을 넣지 않는다. 화면이 첫 문장 앞에만 상품명을 붙인다.
- 1~2문장, 문장부호로 끝난다. 빈칸 `{id}`는 slots의 id와 정확히 같고, 빈칸은 0~3개.
- slot id는 영문 소문자·숫자·_ 만. `{사양}`, `{상품명}`처럼 뭉뚱그린 이름은 쓰지 않는다. placeholder는 "예:"로 시작한다.
- 근거 없는 효능·인증 주장(무독성 보장, 인증 획득, 100% 등)은 넣지 않는다.
- 틀은 `scripts/drafts.mjs`에서 사람이 쓴다.

## 근거 문장 규칙 (evidence, findings.evidence)
- 그 기준을 정확히 말하는 문장만 싣는다. 여러 기준을 늘어놓은 문장, 제품 소개·목록 머리말·출처 안내 문장은 싣지 않는다.
- 한 업종 안에서 같은 문장을 두 기준에 싣지 않는다.
- ID처럼 보이는 문자열, 마크다운 기호, 주소, 이모지, 잘린 문장, 두 문장이 붙은 문자열은 싣지 않는다. 120자 이하.
- 걸러 내는 규칙과 사람이 뺀 문장 목록은 `scripts/evidence.mjs`에 있고 `npm run check:data`가 같은 규칙으로 검사한다.

## 규칙
- 모르는 값은 null, 없는 목록은 []. 필드를 빼지 않는다.
- criteria는 share 내림차순.
- 답변 원문 전체는 싣지 않는다. 짧은 인용만.
- 같은 형식의 가짜 데이터로 화면을 만들 때는 public/data/ 가 아닌 fixtures/ 에 두고, 가짜임을 화면에 표시한다.
