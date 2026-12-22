# 데이터 계약 v1 (2026-12-23, 주인 확정 업종 기준)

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
      "tied_share": 0.33,              // 브랜드와 묶인 답변 비율(보정한 판정)
      "gap": true,                     // 빈 기준 후보
      "by_model": [ { "model_id", "answers": n, "of": n } ],
      "brands": [ { "slug", "name", "answers": n, "genrank_url" } ],   // 최대 5개
      "evidence": [ { "model_id", "question_slug", "question_text", "sentence", "genrank_url", "source_url": string | null } ],  // 최대 3개, 문장 120자 이하
      "price_examples": [ { "model_id", "question_slug", "text", "genrank_url" } ],  // 최대 3개, 없으면 []
      "draft_sentence": "{상품명}은 ... 문장"   // 셀러가 이 기준을 체크했을 때 쓸 문장. 근거 없는 효능·인증 주장은 넣지 않는다
    }
  ],
  "findings": [ { "title", "body", "evidence": [ 위 evidence와 같은 모양 ] } ]  // 이 서비스가 아니면 몰랐을 발견, 1~3개
}

## 규칙
- 모르는 값은 null, 없는 목록은 []. 필드를 빼지 않는다.
- criteria는 share 내림차순.
- 답변 원문 전체는 싣지 않는다. 짧은 인용만.
- 같은 형식의 가짜 데이터로 화면을 만들 때는 public/data/ 가 아닌 fixtures/ 에 두고, 가짜임을 화면에 표시한다.
