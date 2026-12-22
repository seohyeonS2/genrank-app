# AI가 말하는 구매 기준

내일 상품을 올릴 1인 온라인 셀러가 오늘 밤 상세페이지 첫 문단을 쓸 때, AI 6곳이 그 업종 상품을 추천하며 대는 이유(구매 기준)를 보고, 우리 상품이 실제로 충족하는 기준만 체크해 첫 문단 초안을 받아 가는 서비스입니다.

데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr). 숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다.

## 화면

| 주소 | 내용 |
|---|---|
| `/` | 무엇을 하는 서비스인지, 업종 3개 고르기, 이번 주 눈에 띄는 발견 |
| `/c/{업종}/` | 구매 기준 목록(언급 비율, AI별 차이, 지난주 대비, 빈 기준 후보와 판정 기준), 발견, 근거 문장과 GenRank 링크, 첫 문단 초안 만들기 |
| `/c/{업종}/{기준}/` | 기준 하나의 근거 문장, AI별 차이, 함께 나온 브랜드, 가격 예시 |
| `/og/*.png`, `/sitemap.xml`, `/robots.txt` | 빌드할 때 만드는 공유 이미지와 검색용 파일 |

초안 만들기는 셀러가 체크한 기준의 문장만 이어 붙이고 `{상품명}`을 채웁니다(은/는 같은 조사도 맞춤). `{소재}` 같은 자리는 셀러가 실제 사양으로 채웁니다. 상품명과 체크는 브라우저 localStorage에만 저장합니다.

## 실행

Node 20 이상.

```sh
npm install
npm run dev          # 개발 서버 http://localhost:3000
SITE_URL=https://배포주소 npm run build   # 정적 사이트를 out/ 에 만든다
npm run serve        # out/ 을 http://localhost:4173 에서 본다
npm run e2e          # 설치된 Chrome으로 홈 → 업종 → 체크 → 복사를 눌러 보고 screenshots/ 에 저장
```

`SITE_URL`은 sitemap, robots, og:image의 절대 주소에 쓰입니다. 정하지 않으면 `http://localhost:3000`입니다.
`out/`은 어떤 정적 호스팅에도 그대로 올릴 수 있습니다(Next.js `output: 'export'`). 페이지 사이 이동은 일반 링크라 서버 설정이 필요 없습니다.

## 데이터

- 화면은 빌드할 때 `public/data/index.json`과 `public/data/{업종}.json`만 읽습니다. 형식은 데이터 계약 v1(contract.md)을 따릅니다. 화면은 숫자를 새로 계산하지 않습니다.
- `public/data/`가 없으면 `fixtures/`의 가짜 데이터를 쓰고, 모든 화면 위에 "가짜 데이터로 보는 화면입니다"를 띄웁니다. 가짜 데이터는 `node fixtures/make-fixtures.mjs`로 다시 만듭니다.
- 실제 `index.json`은 있는데 업종 파일이 없으면 가짜로 채우지 않고 "데이터 파일이 없습니다"를 보여 줍니다.
- 측정 주가 14일 넘게 지나면 브라우저에서 "측정 주가 오래됐습니다"를 띄웁니다. 기준·근거·브랜드·발견이 비었을 때도 각각 빈 상태 문구가 나옵니다.
- 쓰는 GenRank API 경로와 수집은 데이터 쪽(`scripts/`)이 맡습니다. 방문자 브라우저는 GenRank API를 부르지 않고 API 키도 화면 코드에 없습니다.
- 화면에 다는 GenRank 링크: 카테고리 `https://www.genrank.com/ko-kr/c/{key}`, 질문 `/ko-kr/q/{slug}`, 브랜드 `/ko-kr/e/{slug}` (값은 데이터 파일의 `genrank_url`).

## 구조

```
app/                  페이지(정적 생성), og 이미지 라우트, sitemap, robots
components/           근거 인용, 안내 문구, 기준 사실, 초안 만들기(클라이언트)
lib/data.ts           데이터 읽기(public/data → fixtures → 없음)
lib/draft.ts          초안 문장 합치기와 조사 맞춤
fixtures/             계약과 같은 모양의 가짜 데이터
e2e/                  정적 서버와 브라우저 흐름 점검
```

og 이미지 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)(SIL OFL)입니다.

## AI 도구 사용

화면 코드, 가짜 데이터, 브라우저 점검 스크립트는 Claude Code(Claude)로 작성했고 사람이 범위와 문구를 정했습니다.
