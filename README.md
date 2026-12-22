# AI가 말하는 구매 기준

1인 온라인 셀러가 상세페이지 첫 문단을 쓰기 전에, AI 6곳이 그 업종 상품을 추천할 때 대는 이유(구매 기준)와 그중 아직 맡은 브랜드가 적은 "빈 기준"을 보고, 우리 상품이 실제로 충족하는 기준만 골라 첫 문단 초안을 받아 가는 웹입니다.

여는 순간은 "내일 상품을 올릴 셀러가 오늘 밤 첫 문단을 쓸 때"입니다. 출처: [GenRank.com](https://www.genrank.com/ko-kr). 숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다. 빈 기준이 잘 팔린다는 뜻은 아닙니다.

**배포 주소: https://seohyeons2.github.io/genrank-app/**

## 화면 흐름

1. **홈 `/`**: 실제 데이터로 만든 완성 문단 예시(상품명과 사양만 예시)와 그 첫 문장을 고른 근거 인용, 업종 3개 고르기. 업종마다 그 업종의 빈 기준을 한 줄로 보여 줍니다.
2. **업종 `/c/{업종}/`**: 읽기와 고르기가 한 목록입니다. 맨 위에 빈 기준을 크게 두고("35개 중 14개만 브랜드·제품과 함께"), 나머지는 상위 5개 뒤로 접습니다. 줄을 누르면 근거 문장(GenRank 원문 링크), AI별 차이, 지난주 대비가 펼쳐지고, 체크하면 그 자리에 구체적인 사양 입력칸이 열립니다.
3. **원고(업종 페이지 안)**: PC는 오른쪽에 고정, 휴대폰은 아래 "첫 문단 보기" 막대로 엽니다. 상품명은 첫 문장 앞에만 붙고, 사양을 적으면 문단이 바로 바뀝니다. 빈칸이 남으면 복사 전에 알리고, 문장을 누르면 그 문장의 근거가 보입니다. 입력은 그 기기의 브라우저(localStorage)에만 저장합니다.
4. **기준 `/c/{업종}/{기준}/`**: 기준 하나의 근거 문장, AI별 차이, 함께 이름이 나온 브랜드(GenRank 브랜드 페이지 링크), 가격 예시. "이 기준으로 문단 만들기"를 누르면 그 기준이 체크된 채 업종 페이지가 열립니다.

빈 결과, 데이터 파일 없음, 주간 갱신 지연(`index.json`의 `refresh.status`가 `stale`), 오래된 측정 주(14일 초과)는 화면에서 알립니다. 페이지마다 제목, 설명, og:image가 있고 `sitemap.xml`, `robots.txt`를 함께 만듭니다.

## 업종과 측정 주

| 업종 | GenRank 카테고리 | 질문 | 답변(주) |
|---|---|---|---|
| 반려동물 장난감 | [`products-pets-toys`](https://www.genrank.com/ko-kr/c/products-pets-toys) | 8 | 48 |
| 수납·정리 | [`products-home-storage`](https://www.genrank.com/ko-kr/c/products-home-storage) | 8 | 48 |
| 캐리어 | [`products-fashion-luggage`](https://www.genrank.com/ko-kr/c/products-fashion-luggage) | 8 | 48 |

- 업종마다 전국 질문 8개 × AI 6곳(Claude Haiku 5.5, Gemini 3.5 Flash-Lite, GPT-6 Luna, Google AI Overviews, Naver AI Tab, Naver AI Briefing).
- 지금 데이터: 측정 주 **2026-12-20**(GenRank 방법론 **7.2**), 비교한 지난주 **2026-12-13**(방법론 **7.1**). 두 버전이 다르면 화면의 "지난주 대비" 옆에 작게 적습니다.
- 건강·화장품·식품처럼 광고 표현 규제가 있는 업종은 처음부터 뺐습니다. 10개 후보를 비교한 과정은 `reports/category-comparison.md`에 있습니다.

## 데이터 만드는 법

```
GenRank API v2 ──(scripts/collect.mjs, 원자료가 없을 때만)──> data/raw/            원본, 커밋하지 않음
data/raw/      ──(scripts/build.mjs)────────────────────────> public/data/*.json  화면용, 커밋함
public/data/   ──(scripts/check-data.mjs)───────────────────> 계약 검사
public/data/   ──(next build, 정적 생성)─────────────────────> out/                배포용 정적 파일
```

- 기준은 업종별 사전(`scripts/criteria.mjs`, 기준 이름과 표현 정규식)으로 찾습니다. 같은 입력이면 같은 결과가 나오고, 근거 문장을 그대로 보여 줄 수 있습니다. 단위는 답변이며 한 답변에 여러 번 나와도 1로 셉니다.
- "브랜드와 묶임"은 같은 문장이나 같은 추천 항목에서 그 기준과 함께 브랜드·제품이 나온 경우입니다(`scripts/analyze.mjs`). 업종 파일에 묶인 답변 수(`tied_answers`)를 함께 싣습니다.
- 근거 문장은 그 기준을 정확히 말하는 문장만 고릅니다. 한 업종 안에서 같은 문장을 두 기준에 쓰지 않고, 제품 소개·목록 머리말·여러 기준을 늘어놓은 문장·깨진 문자열은 뺍니다. 규칙과 사람이 뺀 문장 목록은 `scripts/evidence.mjs`에 있고 `npm run check:data`가 같은 규칙으로 검사합니다.
- 상품 설명 초안은 기준마다 사람이 쓴 문장 틀과 빈칸(`scripts/drafts.mjs`)으로 만듭니다. 틀에는 상품명과 근거 없는 효능·인증 주장을 넣지 않습니다.
- 화면용 JSON을 만드는 동안 생성형 AI를 부르지 않습니다. 화면은 JSON 숫자를 새로 계산하지 않고 그대로 보여 줍니다.

### 쓰는 GenRank API v2 경로

Base `https://www.genrank.com/api/v2`, 모두 GET, `Authorization: Bearer <키>`, `language=ko`.

| 경로 | 용도 | 호출 수 |
|---|---|---|
| `/categories/{key}/questions?limit=200` | 업종별 질문 목록 | 10 (업종 후보 10개 비교 때. 세 업종은 그 결과를 다시 씀) |
| `/questions/results?slugs=...` | 최근 측정 주(2026-12-20) 답변 원문·엔티티·인용 | 4 요청, 79 단위 (질문 79개를 25개씩 묶음. 질문 수만큼 한도 차감) |
| `/questions/{slug}/results?week=YYYY-MM-DD` | 지난 측정 주(2026-12-13) 답변 | 24 (세 업종 질문 24개 × 1주) |
| `/methodology` | 두 주의 방법론 버전과 변경 내용 확인 | 1 |
| `/runs?weeks=2` | `npm run data:refresh`에서 새 측정 주가 나왔는지 확인 | 0 (아직 안 씀, 실행할 때 1) |

지금까지 합계: 요청 39회. 모든 응답은 200이었고 429는 없었습니다.

### 한도 고려

- 참가자 한도(분당 30, 하루 1,000, 일요일은 분당 10·하루 100)를 넘지 않도록 요청 간격을 2.6초로 두고, 429면 `Retry-After`를 따릅니다.
- 받은 응답은 `data/raw/`에 저장해 다시 씁니다. 원자료가 다 있으면 `npm run data`는 API를 부르지 않고 키도 읽지 않습니다.
- 일요일(KST, GenRank 주간 측정일)에는 부르지 않습니다. 주 1회, 월요일에 새 측정 주를 받는 것을 기준으로 합니다.
- 모든 호출은 `data/raw/calls.json`에 남고, 작업 라벨(`GENRANK_TASK`)별 예산(`GENRANK_BUDGET`, 기본 120회)을 넘으면 멈춥니다.

### API 키

- 키는 `scripts/collect.mjs`가 데이터를 만들 때만 씁니다. 환경 변수 `GENRANK_API_KEY` 또는 저장소 루트의 `.env.local`(커밋 안 됨, 위치는 `GENRANK_ENV_FILE`로 바꿈)에서 읽고 출력하지 않습니다.
- 화면은 빌드할 때 `public/data/`의 JSON만 읽습니다. 키는 화면 코드, `out/`, 방문자 브라우저 어디에도 가지 않고, 방문자 브라우저는 GenRank API를 부르지 않습니다.

### 지난주 값과 방법론 버전

- `/questions/{slug}/results`의 `week` 파라미터로 지난 측정 주(2026-12-13) 결과를 받을 수 있어 `previous_week`와 `previous_answers`를 채웠다. 같은 사전, 같은 묶임 판정으로 셌다.
- 지난 주 답변은 48·48·47개다(캐리어의 한 답변이 status ok가 아니었다). 이번 주는 모두 48개다.
- 방법론 버전은 지난주 7.1, 이번 주 7.2다. 7.2의 변경은 질문 제안을 받는 방식에 관한 것이라(`/methodology` changelog) 같은 질문의 답변을 비교하는 데는 영향이 없다고 보았다. 7.3(2026-12-27부터)은 업종당 집계 질문 수를 바꾸므로 다음 주에 다시 확인해야 한다.
- 지난주를 받지 못하는 경우(404 등) `collect.mjs`는 그 이유를 `_status.json`에 남기고, `build.mjs`는 `previous_week`와 `previous_answers`를 null로 둔다.

### 묶임 판정과 빈 기준 후보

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

업종마다 문턱에 가장 가까운 빈 기준 후보 하나씩(삼킴 위험, 습기·물기, 기내 반입)은 답변 원문을 모두 다시 읽었다. 조언 문장을 제품 제목으로 잘못 읽은 답변이 4개 있었지만 고쳐도 묶임 비율이 더 낮아져 판정은 그대로다(`reports/gap-audit-2026-12-20.md`).

고친 결과 빈 기준 후보가 줄었고 그대로 두었다(측정 주 2026-12-20):

| 업종 | 기준 수 | 빈 기준 v1 | 빈 기준 v2 |
|---|---|---|---|
| 반려동물 장난감 | 13 | 2 (삼킴·파손, 소리) | 1 (삼킴·파손 안전, 묶임 40%) |
| 수납·정리 | 14 | 4 (하중, 습기, 이동, 꺼내기) | 1 (습기·녹 방지, 묶임 47%) |
| 캐리어 | 16 | 4 (내부수납, 기내규정, 소음, 핸들) | 1 (기내 반입·수하물 규정, 묶임 48%) |

지난주(2026-12-13)에도 같은 세 기준이 빈 기준 후보였다(캐리어는 '충격·스크래치'도 함께). 캐리어와 수납의 후보는 문턱(50%)에 가까워 한두 답변으로 바뀔 수 있다.

## 로컬 실행

Node 20 이상.

```sh
npm install
cp .env.example .env.local      # GENRANK_API_KEY= 에 키를 넣는다 (원자료를 새로 받을 때만 필요)
npm run data                    # 필요한 원자료만 받고 public/data/*.json을 만든다
npm run check:data              # JSON이 데이터 계약을 지키는지 검사한다 (오류 0이어야 함)
SITE_URL=https://배포주소 npm run build   # 정적 사이트를 out/ 에 만든다
npm run serve                   # out/ 을 http://localhost:4173 에서 본다
```

- `public/data/`가 이미 커밋되어 있으므로 키 없이 `npm install && npm run build`만으로도 화면을 만들 수 있습니다.
- `npm run dev`: 개발 서버(http://localhost:3000).
- `npm run data:refresh`: 새 측정 주가 나왔는지 `/runs`로 확인하고, 있으면 받아서 다시 만듭니다.
- `npm run e2e`: 설치된 Chrome으로 (배포본은 `E2E_BASE=https://seohyeons2.github.io/genrank-app npm run e2e`) 홈 → 업종 3개 → 근거 펼치기 → 체크 → 사양 입력 → 빈칸 알림 → 복사 → 기준 페이지를 1280px·390px·360px에서 눌러 보고, 화면 숫자·근거·링크를 JSON과 대조하고, 가로 넘침·누름 영역(44px)·390px 길이(4화면 이내)를 확인하고, `screenshots/`에 저장합니다.
- `SITE_URL`은 sitemap, robots, og:image의 절대 주소에 쓰입니다. 정하지 않으면 `http://localhost:3000`입니다.
- `public/data/`가 없으면 `fixtures/`의 가짜 데이터를 쓰고 모든 화면 위에 "가짜 데이터로 보는 화면입니다"를 띄웁니다. 둘 다 없어도 빌드는 되고 "데이터 파일이 없습니다"를 보여 줍니다.

## 배포

- `main`에 push하면 `.github/workflows/pages.yml`이 `npm ci` → `npm run check:data` → `npm run build`(`BASE_PATH=/genrank-app`, `SITE_URL=https://seohyeons2.github.io/genrank-app`)를 돌리고 `out/`을 GitHub Pages에 올립니다.
- `pages.yml` 빌드는 저장소에 커밋된 `public/data/` JSON만 씁니다(API 키를 쓰지 않음). 데이터 갱신은 아래 주간 자동 갱신이 하고, 로컬에서는 `npm run data`와 `npm run check:data` 뒤 `public/data/`를 커밋해도 됩니다.
- `BASE_PATH`를 주지 않으면(로컬 `npm run dev`, `npm run build`) 사이트는 루트(`/`)에서 돕니다.

## 주간 자동 갱신

`.github/workflows/refresh.yml`이 매주 데이터를 새로 받아 다시 배포합니다.

- **일정**: 월요일 04:00 KST(cron `0 19 * * 0`, UTC 일요일 19:00)와 수동 실행(`workflow_dispatch`). GenRank 한국어 측정은 일요일 00:10 KST에 시작해 01:30 KST 무렵 끝납니다(`/runs`의 `started_at`·`completed_at`, 최근 4주 확인). 일요일(KST)은 참가자 한도가 분당 10·하루 100으로 줄어 피했습니다.
- **순서**: `scripts/check-week.mjs`가 `/runs`를 한 번 불러 새 측정 주가 나왔는지 봅니다. 저장된 주(`public/data/index.json`의 `week_start`)와 같으면 여기서 끝나고 아무것도 커밋하지 않습니다. 새 주가 있으면 수집(`collect.mjs --refresh`) → JSON 생성(`build.mjs`) → `npm run check:data` → `public/data`가 바뀌었을 때만 `github-actions[bot]` 이름으로 "데이터 갱신 YYYY-MM-DD" 커밋 → `pages.yml`을 불러 빌드·배포합니다.
- **호출 수**: 측정 주가 그대로면 1요청. 새 주가 있으면 약 30요청(약 54단위): `/runs` 2, 질문 목록 3, 최근 주 결과 1요청(질문 24개, 24단위), 지난주 결과 24. 요청 간격 2.6초(분당 23회 이하)이고 실행당 예산은 60요청(`GENRANK_BUDGET`)이라 분당 30·하루 1,000 한도 안입니다. 실행 로그 끝에 실제 요청 수를 찍습니다.
- **실패할 때**: 새 측정 주가 나왔는데 수집, 생성, 검사 중 하나가 실패하면 지난 데이터는 그대로 두고 `index.json`의 `refresh.status`만 `stale`로 바꿔(`scripts/mark-refresh.mjs`) "데이터 갱신 실패 표시 YYYY-MM-DD"로 커밋·배포합니다. 화면은 이 값으로 최신 주를 아직 반영하지 못했다고 알립니다. 다음 실행이 성공하면 `ok`로 돌아갑니다. 실패 내용은 Actions 기록에 남습니다.
- **키**: 저장소 비밀값 `GENRANK_API_KEY`로만 넘기고, 스크립트는 키나 `Authorization` 헤더를 출력하지 않습니다. 원자료(`data/raw/`)는 실행 중에만 쓰고 커밋하지 않습니다.
- 수동으로 전체 과정을 점검하려면 Actions에서 `force`를 켜고 실행합니다. 측정 주가 같아도 다시 받아 생성하고, 결과가 같으면 커밋하지 않습니다.

## 폴더 구조

```
app/            페이지(정적 생성), og 이미지 라우트(/og/*.png), sitemap, robots
components/     작업 화면(Workbench)과 원고(Manuscript), 근거 인용, 답변 칸 그림, 안내 문구
lib/            데이터 읽기(public/data → fixtures → 없음), 문장 틀에 사양 넣기와 조사 맞춤, 홈 예시
scripts/        수집·추출·생성·검사 (아래 표)
public/data/    화면용 JSON (커밋함)
fixtures/       계약과 같은 모양의 가짜 데이터 (화면 개발용)
e2e/            정적 서버와 브라우저 흐름 점검
.github/        Pages 배포(pages.yml)와 주간 갱신(refresh.yml) 워크플로
docs/           데이터 계약
reports/        업종 후보 10개 비교 보고서와 수치
verification/   사람이 읽듯 표시한 정답 라벨과 묶임 판정 표본
screenshots/    데스크톱·휴대폰 화면
data/raw/       API 원자료 (커밋하지 않음)
```

| 파일 | 내용 |
|---|---|
| `scripts/config.mjs` | 업종, 경로, 문턱값, 링크 형식 |
| `scripts/criteria.mjs` | 업종별 기준 사전(이름, 설명, 세는 표현) |
| `scripts/drafts.mjs` | 기준별 상품 설명 문장 틀과 빈칸 |
| `scripts/evidence.mjs` | 근거 문장 고르기 규칙과 사람이 뺀 문장 목록 |
| `scripts/analyze.mjs` | 문장 나누기, 기준 찾기, 묶임 판정(v1은 전후 비교용) |
| `scripts/load.mjs` | 저장된 원자료 읽기(주별) |
| `scripts/check-week.mjs` | 주간 갱신에서 새 측정 주가 나왔는지 확인(`/runs` 1회) |
| `scripts/collect.mjs` | API 수집(필요할 때만) |
| `scripts/build.mjs` | 화면용 JSON 생성 |
| `scripts/check-data.mjs` | JSON 검사 |
| `scripts/mark-refresh.mjs` | `index.json`의 갱신 상태(`ok`/`stale`) 기록 |
| `scripts/tie-audit.mjs`, `scripts/show-sample.mjs`, `scripts/sample.mjs` | 사람이 읽고 판정하기 위한 표본 도구 |

데이터 계약 v2(화면용 JSON 형식)는 [`docs/contract.md`](docs/contract.md)에 있습니다.

## 한계

- **판정은 추정입니다.** 기준은 손으로 만든 사전으로 찾고, 사전에 없는 기준은 세지 않습니다.
- 사전 정확도: 업종 후보 10개에서 답변 120개를 사람이 읽듯 표시한 정답과 비교해 **정밀도 0.88, 재현율 0.95**(자동 태그 847개, 오탐 102, 누락 39)였습니다. 재현율은 사전 대비 재현율이고, 각 업종은 사전을 고치기 전 버전으로 쟀습니다(`reports/category-comparison.md`). 세 업종만 보면 반려동물 장난감 0.92/0.94, 수납·정리 0.83/0.96, 캐리어 0.92/0.97입니다.
- 묶임 판정 v2의 표본 오분류는 약 5%입니다(`verification/tie-audit-v2.json`). 표본 판정은 AI 코딩 도우미가 원문을 읽고 했으며 사람이 다시 확인하지는 않았습니다.
- 업종마다 한 주 48답변이라 1답변이 약 2%p입니다. AI별 수치는 8답변 기준입니다. 빈 기준 후보 중 캐리어와 수납은 문턱(50%)에 가까워 한두 답변으로 바뀔 수 있습니다.
- '후기·평점'은 답변이 정보 출처를 밝히는 문장("리뷰 기사에서…")에도 걸립니다.

## 출처 표기와 이용약관

- 화면마다 "출처: GenRank.com"을 적고, 데이터가 보이는 곳마다 원문 페이지를 링크합니다: 카테고리 `https://www.genrank.com/ko-kr/c/{key}`, 질문 `https://www.genrank.com/ko-kr/q/{slug}`, 브랜드 `https://www.genrank.com/ko-kr/e/{slug}`(URL 인코딩). 측정 주도 함께 적습니다.
- AI 답변 원문 전체는 싣지 않고 기준마다 120자 이하 짧은 인용을 최대 3개만 싣습니다. GenRank 지수나 색인 전체를 다시 배포하지 않으며, 원자료(`data/raw/`)는 저장소에 올리지 않습니다.

## AI 도구 사용

작품을 만드는 데 쓴 AI 도구와 각자 한 일은 [`ai-log.md`](ai-log.md)에 적었습니다. 화면과 데이터 생성 과정에서는 생성형 AI를 부르지 않습니다.

화면(부분 글꼴로 함께 배포)과 og 이미지 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)(SIL OFL)입니다.
