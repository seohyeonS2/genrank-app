# AGENTS.md

이 저장소에서 일하는 코딩 에이전트와 사람을 위한 안내. 무엇인지와 데이터 흐름은 README.md, 화면용 JSON 형식은 docs/contract.md에 있다.

## 명령어

```sh
npm install
npm run data          # 원자료(data/raw/)가 없을 때만 GenRank API를 부르고 public/data/*.json을 만든다
npm run data:refresh  # 새 측정 주 확인 후 받아서 다시 만든다 (API 호출)
npm run check:data    # public/data가 계약을 지키는지 검사. 오류 0이어야 커밋한다
npm run typecheck     # tsc --noEmit
npm run build         # 정적 사이트를 out/에 만든다 (SITE_URL 환경 변수로 절대 주소)
npm run serve         # out/을 http://localhost:4173에서 서비스
npm run e2e           # 설치된 Chrome으로 흐름 점검, 숫자 대조, screenshots/ 갱신
```

## 폴더 역할

- `scripts/`: 새 주 확인(check-week), 수집(collect), 추출(analyze, criteria), 근거 고르기(evidence), 문장 틀(drafts), 생성(build), 검사(check-data), 갱신 상태(mark-refresh). API 키를 쓰는 곳은 `scripts/check-week.mjs`와 `scripts/collect.mjs`뿐이다.
- `public/data/`: 화면용 JSON. `scripts/build.mjs`가 만든다. 손으로 고치지 않는다.
- `app/`, `components/`, `lib/`: Next.js 정적 화면. 빌드할 때 `public/data/`만 읽는다.
- `fixtures/`: 계약과 같은 모양의 가짜 데이터. `public/data/`가 없을 때만 쓰이고 화면에 "가짜 데이터" 배너가 뜬다.
- `e2e/`: 정적 서버와 브라우저 점검 스크립트.
- `docs/contract.md`: 데이터 계약. `reports/`, `verification/`: 업종 비교와 판정 표본.
- `data/raw/`: API 원자료. 커밋하지 않는다(.gitignore).

## 규칙

- API 키는 서버 쪽(데이터를 만드는 스크립트)에서만 쓴다. 키를 출력하거나 로그·커밋·화면 코드에 넣지 않는다. 키는 환경 변수 `GENRANK_API_KEY` 또는 커밋하지 않는 `.env.local`에 둔다.
- `data/raw/`, `.env*`(`.env.example` 제외), `.cache/`, `out/`, `.next/`는 커밋하지 않는다.
- 화면 숫자는 `public/data/*.json`과 일치해야 한다. 화면에서 숫자를 새로 계산하지 않는다(초안 문장 합치기만 한다). 데이터를 고칠 때는 `scripts/`를 고치고 다시 생성한다.
- 데이터가 보이는 곳마다 "출처: GenRank.com", GenRank 원문 페이지 링크, 측정 주를 단다. 답변 원문 전체나 색인 전체를 싣지 않는다.
- "AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다", "빈 기준이 잘 팔린다는 뜻은 아닙니다" 안내를 지운다면 대신할 문구를 둔다.
- 일요일(KST)에는 API를 부르지 않는다. 호출은 `data/raw/calls.json`에 남는다.
- 개인 경로, 이메일, 토큰을 파일에 적지 않는다.
- 커밋 메시지는 한국어 제목 한 줄만 쓴다. 본문과 Co-Authored-By 줄은 넣지 않는다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
