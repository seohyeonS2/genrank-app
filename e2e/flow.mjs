// 실제 브라우저(설치된 Chrome)로 홈 → 업종 3개 → 기준 페이지 → 체크 → 복사를 눌러 보고,
// 화면 숫자를 데이터 JSON과 대조하고, 스크린샷을 screenshots/ 에 남긴다.
// 사용: npm run build && npm run e2e
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const PORT = 4173;
// E2E_BASE를 주면 그 주소(배포본)를 점검하고, 없으면 out/을 로컬 서버로 띄운다.
const REMOTE = process.env.E2E_BASE?.replace(/\/$/, '');
const BASE = REMOTE || `http://localhost:${PORT}`;
const DIR = existsSync('public/data/index.json') ? 'public/data' : 'fixtures';
const index = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8'));
const cats = index.categories.map((c) => JSON.parse(readFileSync(`${DIR}/${c.key}.json`, 'utf8')));
console.log(`데이터: ${DIR}, 대상: ${BASE}`);

const server = REMOTE ? null : await serve(PORT);
const browser = await chromium.launch({ channel: 'chrome' });
const log = (...a) => console.log('-', ...a);
const problems = [];
const pct = (s) => `${Math.round(s * 100)}%`;
const norm = (s) => s.replace(/\s+/g, ' ').trim();

function expectedWeek(c, cat) {
  if (!cat.previous_week) return '지난주 측정 없음';
  if (c.previous_answers === null) return `지난주(${cat.previous_week}) 기록 없음`;
  if (c.previous_answers === c.answers) return `지난주와 같음(${c.previous_answers}개)`;
  return `지난주 ${c.previous_answers}개 → 이번 주 ${c.answers}개로 ${c.answers > c.previous_answers ? '늘었음' : '줄었음'}`;
}

async function run(name, viewport, isMobile) {
  const ctx = await browser.newContext({ viewport, isMobile, hasTouch: isMobile, deviceScaleFactor: 1, locale: 'ko-KR' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${name} pageerror: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${name} ${r.status()}: ${r.url()}`));

  const overflow = async (label) => {
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (w[0] > w[1]) problems.push(`${name} ${label}: 가로 넘침 ${w[0]} > ${w[1]}`);
  };
  const smallTargets = async (label) => {
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main a, main button, main input:not([type=checkbox]), main summary, main label.check')]
        .filter((el) => !el.closest('figcaption') && !el.closest('.meta') && !el.closest('p') && !el.closest('nav'))
        .map((el) => ({ t: (el.textContent || '').trim().slice(0, 30), r: el.getBoundingClientRect() }))
        .filter((x) => x.r.width > 0 && x.r.height < 44)
        .map((x) => `${x.t}(${Math.round(x.r.height)}px)`),
    );
    if (small.length) problems.push(`${name} ${label}: 44px 미만 터치 대상 ${small.join(', ')}`);
  };

  await page.goto(`${BASE}/`);
  log(name, '홈:', await page.locator('h1').innerText());
  if (await page.getByText('가짜 데이터로 보는 화면').count()) log(name, '가짜 데이터 배너 있음');
  await overflow('홈');
  await smallTargets('홈');
  await page.screenshot({ path: `screenshots/${name}-1-home.png`, fullPage: true });

  for (const [ci, cat] of cats.entries()) {
    await page.goto(`${BASE}/`);
    await page.locator('.choose a', { hasText: cat.name }).click();
    await page.waitForURL(`**/c/${cat.key}/`);
    await overflow(cat.key);
    await smallTargets(cat.key);
    if (ci === 0) await page.screenshot({ path: `screenshots/${name}-2-category.png`, fullPage: true });

    // 대조: 기준 2개 (가장 많이 나온 것, 빈 기준 후보 또는 두 번째)
    if (name === 'desktop') {
      const picks = [cat.criteria[0], cat.criteria.find((c) => c.gap && c !== cat.criteria[0]) ?? cat.criteria[1]];
      for (const c of picks) {
        const li = page.locator(`#k-${c.id}`);
        const text = norm(await li.innerText());
        const share = `답변 ${cat.answers_total}개 중 ${c.answers}개(${pct(c.share)})`;
        const wk = expectedWeek(c, cat);
        const ev = c.evidence[0];
        const href = ev ? await li.locator('figcaption a', { hasText: 'GenRank 질문 페이지' }).getAttribute('href') : null;
        const ok = text.includes(share) && text.includes(wk) && (!ev || (text.includes(ev.sentence) && href === ev.genrank_url));
        log(`대조 ${cat.key}/${c.id}: ${share} | ${wk} | 근거 "${ev?.sentence.slice(0, 30)}…" | ${href} → ${ok ? '일치' : '불일치'}`);
        if (!ok) problems.push(`대조 불일치 ${cat.key}/${c.id}`);
      }
      const catHref = await page.locator('.meta a').first().getAttribute('href');
      if (catHref !== cat.genrank_url) problems.push(`${cat.key} 카테고리 링크 ${catHref}`);
    }

    // 기준 페이지
    const c0 = cat.criteria[0];
    await page.locator(`#k-${c0.id} h3 a`).click();
    await page.waitForURL(`**/c/${cat.key}/${c0.id}/`);
    await overflow(`${cat.key}/${c0.id}`);
    await smallTargets(`${cat.key}/${c0.id}`);
    for (const b of c0.brands) {
      const h = await page.locator('.inline-list a', { hasText: b.name }).first().getAttribute('href');
      if (h !== b.genrank_url) problems.push(`브랜드 링크 ${b.name}: ${h}`);
    }
    if (ci === 0) await page.screenshot({ path: `screenshots/${name}-4-criterion.png`, fullPage: true });
    await page.getByRole('link', { name: /첫 문단 초안 만들기로 가기/ }).click();
    await page.waitForURL(`**/c/${cat.key}/#draft`);

    // 체크 → 복사
    const g = cat.criteria.find((c) => c.gap) ?? cat.criteria[0];
    const chosen = [g, cat.criteria.find((c) => c !== g)];
    await page.getByLabel('상품명').fill('바른상품');
    for (const c of chosen) await page.locator('.check', { hasText: c.name }).first().locator('input').check();
    const draft = await page.locator('.draft-text').innerText();
    for (const c of chosen) {
      const head = c.draft_sentence.replace(/\{상품명\}(은|는|이|가|을|를)?/, '').slice(0, 12);
      if (!draft.includes(head)) problems.push(`${name} ${cat.key}: 초안에 ${c.id} 문장 없음`);
    }
    if (draft.includes('{상품명}')) problems.push(`${name} ${cat.key}: 상품명 치환 안 됨`);
    await page.getByRole('button', { name: '문단 복사' }).click();
    await page.getByText('복사했습니다').waitFor();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    if (clip !== draft) problems.push(`${name} ${cat.key}: 클립보드가 초안과 다름`);
    log(name, cat.key, '체크', chosen.map((c) => c.id).join('+'), '→ 복사:', clip.slice(0, 70) + '…');
    await overflow(`${cat.key} 초안`);
    if (ci === 0) {
      await page.locator('.draft-out').evaluate((el) => el.scrollIntoView({ block: 'end' }));
      await page.screenshot({ path: `screenshots/${name}-3-draft-copied.png` });
      await page.reload();
      await page.waitForFunction(() => document.querySelectorAll('.check input:checked').length === 2);
      log(name, '새로 고침 뒤 체크 유지됨');
    }
  }
  await ctx.close();
}

try {
  await run('desktop', { width: 1280, height: 860 }, false);
  await run('mobile', { width: 360, height: 780 }, true);
} finally {
  await browser.close();
  server?.close();
}
console.log(problems.length ? `문제 ${problems.length}개:\n${problems.join('\n')}` : '문제 없음');
