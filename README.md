# AI가 말하는 구매 기준

내일 상품을 올릴 1인 온라인 셀러가 오늘 밤 상세페이지 첫 문단을 쓸 때, AI 6곳이 그 업종 상품을 추천하며 대는 이유(구매 기준)를 보고, 우리 상품이 실제로 충족하는 기준만 체크해 첫 문단 초안을 받아 가는 서비스입니다.

데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr). 숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다. 빈 기준이 잘 팔린다는 뜻은 아닙니다.

업종(2026-12-22 확정): 반려동물 장난감 `products-pets-toys`, 수납·정리 `products-home-storage`, 캐리어 `products-fashion-luggage`. 업종마다 전국 질문 8개 × AI 6곳 = 답변 48개.

## 화면

| 주소 | 내용 |
|---|---|
| `/` | 무엇을 하는 서비스인지, 업종 3개 고르기, 이번 주 눈에 띄는 발견 |
| `/c/{업종}/` | 구매 기준 목록(언급 비율, AI별 차이, 지난주 대비와 두 주의 방법론 버전, 빈 기준 후보와 판정 기준), 발견, 근거 문장과 GenRank 링크, 첫 문단 초안 만들기 |
| `/c/{업종}/{기준}/` | 기준 하나의 근거 문장, AI별 차이, 함께 나온 브랜드, 가격 예시 |
| `/og/*.png`, `/sitemap.xml`, `/robots.txt` | 빌드할 때 만드는 공유 이미지와 검색용 파일 |

초안 만들기는 셀러가 체크한 기준의 `draft_sentence`만 이어 붙이고 `{상품명}`을 채웁니다(은/는 같은 조사도 맞춤). `{사양}` 자리는 셀러가 실제 사양으로 채웁니다. 상품명과 체크는 브라우저 localStorage에만 저장합니다.

## 실행

Node 20 이상.

```sh
npm install
npm run dev                                # 개발 서버 http://localhost:3000
SITE_URL=https://배포주소 npm run build     # 정적 사이트를 out/ 에 만든다
npm run serve                              # out/ 을 http://localhost:4173 에서 본다
npm run e2e                                # 설치된 Chrome으로 홈 → 업종 3개 → 기준 → 체크 → 복사, 숫자 대조, screenshots/ 저장

npm run data          # 필요한 원자료가 없을 때만 API를 부르고, public/data/*.json을 만든다
npm run check:data    # 만든 JSON이 계약을 지키는지 검사한다
npm run data:refresh  # 새 측정 주가 나왔는지 /runs로 확인하고, 있으면 받아서 다시 만든다
```

- `SITE_URL`은 sitemap, robots, og:image의 절대 주소에 쓰입니다. 정하지 않으면 `http://localhost:3000`입니다.
- `out/`은 어떤 정적 호스팅에도 그대로 올릴 수 있습니다(Next.js `output: 'export'`). 페이지 사이 이동은 일반 링크라 서버 설정이 필요 없습니다.
- API 키는 저장소 밖 `.env.local`의 `GENRANK_API_KEY`에서 읽습니다(위치는 `GENRANK_ENV_FILE`로 바꿈). 키는 출력하지 않고, 화면 코드와 `out/`에는 들어가지 않습니다. 방문자 브라우저는 GenRank API를 부르지 않습니다.
- 원자료(`data/raw/`)는 커밋하지 않습니다. 원자료가 다 있으면 `npm run data`는 API를 부르지 않고 키도 읽지 않습니다.
- 일요일(KST, GenRank 주간 측정일)에는 API를 부르지 않습니다. 요청 간격은 2.6초이고, 호출은 `data/raw/calls.json`에 남습니다. 작업 라벨(`GENRANK_TASK`)별 예산은 120회(`GENRANK_BUDGET`)입니다.

## 데이터 흐름

```
GenRank API ──(scripts/collect.mjs, 필요할 때만)──> data/raw/            (원본, 커밋 안 함)
data/raw/  ──(scripts/build.mjs)──────────────────> public/data/*.json  (화면용, 커밋함)
public/data/ ──(scripts/check-data.mjs)───────────> 계약 검사
```

1. 수집 `scripts/collect.mjs`
   - 업종별 질문 목록: `data/raw/questions-{key}.json`
   - 최근 측정 주 결과: `data/raw/results/{slug}.json`(업종 비교 때 받은 2026-12-20 주. 다시 받지 않았다), 이후 주는 `data/raw/weeks/{week}/{slug}.json`
   - 지난 측정 주 결과: `data/raw/weeks/{week}/{slug}.json`, 받았는지는 같은 폴더 `_status.json`
2. 추출 `scripts/analyze.mjs` + 사전 `scripts/criteria.mjs`
   - 답변을 문장으로 나누고 업종별 기준 사전(정규식)과 맞춘다. 단위는 답변이다(한 답변에 여러 번 나와도 1).
   - 문장마다 "브랜드·제품과 묶였는지"를 판정한다(아래 "묶임 판정").
3. 생성 `scripts/build.mjs`
   - `index.json`, `{key}.json`. 기준은 언급 비율 내림차순.
   - 근거 문장(기준마다 최대 3개, 120자 이하): 브랜드 없이 말한 문장을 먼저, AI가 겹치지 않게 고른다. 정보 출처나 "구매 전 확인하세요" 같은 문장은 뺀다.
   - 가격 예시(최대 3개): 기준 문장에 가격이 있거나, 같은 항목(제목)에 있는 가격 문장.
   - `findings`(1~3개): 빈 기준 후보, AI별 차이가 가장 큰 기준, 지난주 대비 변화가 가장 큰 기준(6개 이상 차이, '후기·평점' 제외)을 데이터에서 계산해 만든다. 근거 문장을 함께 싣는다.
   - `draft_sentence`: 셀러가 그 기준을 실제로 충족한다고 체크했을 때 쓸 문장. `{상품명}`과 `{사양}` 자리만 있고, 효능·안전·인증을 단정하지 않는다. 사양은 셀러가 채운다.
   - 내용이 그대로면 파일을 다시 쓰지 않는다(`generated_at`도 유지).
4. 검사 `scripts/check-data.mjs`
   - 계약 필드가 모두 있는지(모르는 값 null, 없는 목록 []), 개수 제한(브랜드 5, 근거 3, 가격 3, findings 1~3)
   - 인용 120자 이하, GenRank 링크 형식(`/ko-kr/c/{key}`, `/ko-kr/e/{slug 인코딩}`, `/ko-kr/q/{slug}`), source_url 형식
   - share = answers / answers_total, gap이 문턱값과 맞는지, 정렬, AI별 합계, index와 업종 파일이 맞는지
   - 초안 문장에 허용 외 자리표시나 "무독성·예방·보장" 같은 단정 표현이 없는지

화면 쪽:

- 화면은 빌드할 때 `public/data/index.json`과 `public/data/{업종}.json`만 읽습니다(계약: 데이터 계약 v1). 화면은 숫자를 새로 계산하지 않습니다.
- 계약에 더해 `previous_methodology_version`(지난 측정 주의 GenRank 방법론 버전, 모르면 null)을 업종 파일에 싣습니다. 이번 주와 다르면 "지난주 대비" 옆에 작게 적습니다.
- `public/data/`가 없으면 `fixtures/`의 가짜 데이터를 쓰고 모든 화면 위에 "가짜 데이터로 보는 화면입니다"를 띄웁니다(`node fixtures/make-fixtures.mjs`로 다시 만듦). 둘 다 없어도 빌드는 되고 "데이터 파일이 없습니다"를 보여 줍니다.
- 실제 `index.json`은 있는데 업종 파일이 없으면 가짜로 채우지 않고 "데이터 파일이 없습니다"를 보여 줍니다.
- 측정 주가 14일 넘게 지나면 브라우저에서 "측정 주가 오래됐습니다"를 띄웁니다. 기준·근거·브랜드·발견이 비었을 때도 빈 상태 문구가 나옵니다.
- 화면에 다는 GenRank 링크: 카테고리 `https://www.genrank.com/ko-kr/c/{key}`, 질문 `/ko-kr/q/{slug}`, 브랜드 `/ko-kr/e/{slug}` (값은 데이터 파일의 `genrank_url`).

## 쓴 API 경로

Base `https://www.genrank.com/api/v2`, 모두 GET, `Authorization: Bearer <키>`, `language=ko`.

| 경로 | 용도 | 이번 작업 호출 |
|---|---|---|
| `/categories/{key}/questions?limit=200` | 업종별 질문 목록 | 0 (업종 비교 때 받은 것 사용) |
| `/questions/results?slugs=...` | 최근 측정 주 답변 원문·엔티티·인용 | 0 (업종 비교 때 받은 2026-12-20 주 사용) |
| `/questions/{slug}/results?week=YYYY-MM-DD` | 지난 측정 주 답변 | 24 (질문 24개 × 2026-12-13) |
| `/methodology` | 두 주의 방법론 버전 차이 확인 | 1 |
| `/runs?weeks=2` | `data:refresh`에서 새 측정 주 확인 | 0 |

이번 작업 호출: 25회(예산 120회), 모두 200. 업종 비교 작업의 호출(14회 요청, 89단위)은 따로다.

## 지난주 값(previous_week)

- `/questions/{slug}/results`의 `week` 파라미터로 지난 측정 주(2026-12-13) 결과를 받을 수 있어 `previous_week`와 `previous_answers`를 채웠다. 같은 사전, 같은 묶임 판정으로 셌다.
- 지난 주 답변은 48·48·47개다(캐리어의 한 답변이 status ok가 아니었다). 이번 주는 모두 48개다.
- 방법론 버전은 지난주 7.1, 이번 주 7.2다. 7.2의 변경은 질문 제안을 받는 방식에 관한 것이라(`/methodology` changelog) 같은 질문의 답변을 비교하는 데는 영향이 없다고 보았다. 7.3(2026-12-27부터)은 업종당 집계 질문 수를 바꾸므로 다음 주에 다시 확인해야 한다.
- 지난주를 받지 못하는 경우(404 등) `collect.mjs`는 그 이유를 `_status.json`에 남기고, `build.mjs`는 `previous_week`와 `previous_answers`를 null로 둔다.

## 묶임 판정과 빈 기준 후보

"빈 기준 후보"는 답변의 20% 이상에서 나오고, 그 기준을 말한 답변 가운데 특정 브랜드·제품 설명과 함께 나온 답변이 절반 이하인 기준이다. 잘 팔린다는 뜻은 아니다.

업종 비교 때의 판정(v1)은 "안 묶임" 문장의 약 28%가 실제로는 제품 설명이었다. v2에서 고친 점(`scripts/analyze.mjs` 머리 주석):

- 같은 항목 블록의 제목 줄(`#` 제목, 굵은 글씨 줄)의 브랜드를 아래 문단이 물려받는다. 제목 아래가 상품 링크 목록이면 엔티티 목록에 없어도 제품 제목으로 본다.
- 상품 링크만 있는 줄(판매 페이지 제목)은 기준 찾기에 쓰지 않는다.
- 표기 차이(쌤/샘), 엔티티 이름 괄호 안의 영문을 별칭으로 쓴다.
- Google AI Overviews 원문에서 브랜드 링크 글자가 빠진 줄(`- : 설명`, `, , 등`)은 묶임으로 본다.
- 목록 항목 제목이 제품명처럼 보이면 묶임으로 본다. 조언에 흔한 말(유무, 확인, 선택 등)이 있으면 제외한다.
- 브랜드를 말한 문단 바로 뒤의 사양 불릿(`- 가격:`, `- 크기·무게:`)과 들여 쓴 이어지는 줄은 위 항목을 물려받는다.

다시 읽은 결과(`verification/tie-audit-v2.json`, 표본 도구 `node scripts/tie-audit.mjs`):

| | 표본 | 잘못 분류 |
|---|---|---|
| v1 (업종 비교, 10개 업종) | 안 묶임 86문장 | 24 (28%) |
| v2 1차 수정 | 안 묶임 71문장 | 16 (22.5%) |
| v2 최종, 안 묶임인데 제품 설명 | 무작위 60문장 | 3 (5%) |
| v2 최종, 새로 묶였는데 일반 조언 | 무작위 40문장 | 2 (5%) |

표본 판정은 이 작업을 한 AI 코딩 도우미가 원문을 읽고 했으며, 사람이 다시 확인하지는 않았다.

고친 결과 빈 기준 후보가 줄었고 그대로 두었다(측정 주 2026-12-20):

| 업종 | 기준 수 | 빈 기준 v1 | 빈 기준 v2 |
|---|---|---|---|
| 반려동물 장난감 | 13 | 2 (삼킴·파손, 소리) | 1 (삼킴·파손 안전, 묶임 40%) |
| 수납·정리 | 14 | 4 (하중, 습기, 이동, 꺼내기) | 1 (습기·녹 방지, 묶임 47%) |
| 캐리어 | 16 | 4 (내부수납, 기내규정, 소음, 핸들) | 1 (기내 반입·수하물 규정, 묶임 48%) |

지난주(2026-12-13)에도 같은 세 기준이 빈 기준 후보였다(캐리어는 '충격·스크래치'도 함께). 캐리어와 수납의 후보는 문턱(50%)에 가까워 한두 답변으로 바뀔 수 있다.

## 한계

- 기준은 손으로 만든 사전으로 찾는다. 사전에 없는 기준은 세지 않는다. 사전 정밀도·재현율은 업종 비교 보고서(`reports/category-comparison.md` 3절) 수치이고, 이번 판정 변경 뒤 다시 재지 않았다.
- 업종마다 한 주 48답변이라 1답변이 약 2%p다. AI별 수치는 8답변 기준이다.
- '후기·평점'은 답변이 정보 출처를 밝히는 문장("리뷰 기사에서…")에도 걸린다.
- 업종 비교 보고서의 재현 명령(`scripts/extract.mjs`)은 이번에 정리되어 없어졌다. 그 수치는 커밋 `bdca3cf`에서 재현된다.

## 코드 구조

```
app/                  페이지(정적 생성), og 이미지 라우트, sitemap, robots
components/           근거 인용, 안내 문구, 기준 사실, 초안 만들기(클라이언트)
lib/data.ts           데이터 읽기(public/data → fixtures → 없음)
lib/draft.ts          초안 문장 합치기와 조사 맞춤
fixtures/             계약과 같은 모양의 가짜 데이터
e2e/                  정적 서버와 브라우저 흐름 점검
scripts/              수집·추출·생성·검사 (아래 표)
public/data/          화면용 JSON (커밋함)
reports/, verification/  업종 비교 보고서와 사람이 읽고 판정한 표본
```

### 스크립트

| 파일 | 내용 |
|---|---|
| `scripts/config.mjs` | 업종, 경로, 문턱값, 링크 형식 |
| `scripts/criteria.mjs` | 업종별 기준 사전(이름, 설명, 표현, 초안 문장) |
| `scripts/analyze.mjs` | 문장 나누기, 기준 찾기, 묶임 판정(v1은 전후 비교용) |
| `scripts/load.mjs` | 저장된 원자료 읽기(주별) |
| `scripts/collect.mjs` | API 수집(필요할 때만) |
| `scripts/build.mjs` | 화면용 JSON 생성 |
| `scripts/check-data.mjs` | JSON 검사 |
| `scripts/tie-audit.mjs`, `scripts/show-sample.mjs`, `scripts/sample.mjs` | 사람이 읽고 판정하기 위한 표본 도구 |

og 이미지 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)(SIL OFL)입니다.

## AI 도구 사용 범위

- 화면 코드, 가짜 데이터, 브라우저 점검 스크립트는 AI 코딩 도우미(Claude Code)로 작성했고, 사람이 범위와 문구를 정했습니다.
- 데이터 쪽 스크립트, 기준 설명·초안 문장, 묶임 판정 규칙과 표본 판정도 Claude Code로 작성했습니다.
- 화면용 JSON은 저장된 GenRank 답변에서 규칙으로 계산하며, 생성 과정과 화면 어디에서도 생성형 AI를 부르지 않습니다. 수치와 인용의 출처는 GenRank.com입니다.
