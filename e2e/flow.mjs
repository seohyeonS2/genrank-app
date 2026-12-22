// 설치된 Chrome으로 홈 → 업종 → 체크 → 사양 입력 → 빈칸 알림 → 복사 → 기준 페이지 → 체크된 채 돌아오기를 눌러 보고,
// 화면 숫자를 데이터 JSON과 대조하고, screenshots/ 를 갱신한다. 세 너비를 동시에 돌린다.
// 사용: npm run build && npm run e2e   (배포본: E2E_BASE=https://… npm run e2e)
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const PORT = Number(process.env.E2E_PORT ?? 4173);
const REMOTE = process.env.E2E_BASE?.replace(/\/$/, '');
const BASE = REMOTE || `http://localhost:${PORT}`;
const REAL = process.env.DATA_DIR || 'public/data';
const DIR = existsSync(`${REAL}/index.json`) ? REAL : 'fixtures';
const json = (f) => JSON.parse(readFileSync(`${DIR}/${f}.json`, 'utf8'));
const cats = json('index').categories.map((c) => json(c.key));
console.log(`데이터: ${DIR}, 대상: ${BASE}`);

const server = REMOTE ? null : await serve(PORT);
const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];
const norm = (s) => s.replace(/\s+/g, ' ').trim();

async function run(name, viewport) {
  const phone = viewport.width < 1024;
  const log = (...a) => console.log('-', name, ...a);
  const bad = (m) => problems.push(`${name} ${m}`);
  const ctx = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1, locale: 'ko-KR' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  // 클립보드는 세 창이 함께 쓰므로, 창마다 마지막으로 복사한 글을 따로 적어 둔다
  await ctx.addInitScript(() => {
    navigator.clipboard.writeText = async (t) => void (window.__copied = t);
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => bad(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && bad(`console: ${m.text()}`));
  page.on('response', (r) => r.status() >= 400 && bad(`${r.status()}: ${r.url()}`));
  const shot = (n, fullPage = false) => page.screenshot({ path: `screenshots/${name}-${n}.png`, fullPage });

  /** 가로 넘침, 누름 영역, 웹 글꼴 */
  async function layout(label) {
    const r = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small: [...document.querySelectorAll('a, button, input, summary, label')]
        .filter((el) => !el.closest('p') && !(el.matches('input[type=checkbox]') && el.closest('label')))
        .map((el) => ({ t: (el.textContent || el.id).trim().slice(0, 24), r: el.getBoundingClientRect() }))
        .filter((x) => x.r.width > 0 && x.r.height < 43.5)
        .map((x) => `${x.t}(${Math.round(x.r.height)}px)`),
      font: [...document.fonts].some((f) => f.family.includes('Pretendard Variable') && f.status === 'loaded'),
    }));
    if (r.over > 0) bad(`${label}: 가로 넘침 ${r.over}px`);
    if (r.small.length) bad(`${label}: 44px 미만 ${r.small.join(', ')}`);
    if (!r.font) bad(`${label}: 웹 글꼴이 실리지 않음`);
  }
  const ready = () => page.evaluate(() => document.fonts.ready.then(() => true));
  const draftBox = () => page.locator('[data-testid=draft]:visible');
  const openSheet = async () => phone && (await page.getByRole('button', { name: /첫 문단 보기/ }).click());
  const closeSheet = async () => phone && (await page.getByRole('button', { name: '닫기' }).click());

  await page.goto(`${BASE}/`);
  await ready();
  await layout('홈');
  const home = norm(await page.locator('main').innerText());
  for (const cat of cats) {
    const g = cat.criteria.find((c) => c.gap);
    if (g && !home.includes(`${g.name}: AI 답변 ${g.answers}개 중 ${g.tied_answers}개만 브랜드와 함께`)) bad(`홈: ${cat.name} 한 줄이 데이터와 다름`);
  }
  if (/\[|\{/.test(await page.locator('.paper-text').innerText())) bad('홈: 예시 문단에 빈칸이 남음');
  await shot('1-home', true);

  for (const [ci, cat] of cats.entries()) {
    await page.goto(`${BASE}/`);
    await page.locator('.pick a', { hasText: cat.name }).click();
    await page.waitForURL(`**/c/${cat.key}/`);
    await ready();
    await layout(cat.key);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    log(cat.name, `접힌 길이 ${h}px = ${(h / viewport.height).toFixed(2)}화면`);
    if (viewport.width === 390 && h > viewport.height * 4) bad(`${cat.key}: 4화면을 넘음(${h}px)`);
    if (ci === 0) await shot('2-category', true);

    // 숫자·근거 대조: 모든 기준
    const more = page.getByRole('button', { name: /나머지 기준/ });
    if (await more.count()) await more.click();
    for (const c of cat.criteria) {
      const box = page.locator(`#k-${c.id}`);
      const text = norm(await box.textContent());
      const want = c.gap
        ? [`AI 답변 ${cat.answers_total}개 중 ${c.answers}개가`, `그 ${c.answers}개 중 ${c.tied_answers}개만`]
        : [`${cat.answers_total}개 중 ${c.answers}개`];
      for (const w of [...want, ...c.evidence.map((e) => norm(e.sentence))]) if (!text.includes(w)) bad(`${cat.key}/${c.id}: "${w}" 없음`);
      const hrefs = await box.locator('figcaption a').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
      for (const e of c.evidence) if (!hrefs.includes(e.genrank_url)) bad(`${cat.key}/${c.id}: 원문 링크 없음`);
    }

    // 줄을 눌러 근거 펼치기
    const g = cat.criteria.find((c) => c.gap) ?? cat.criteria[0];
    const other = cat.criteria.find((c) => c !== g && c.draft.slots.length > 0);
    await page.locator(`#k-${other.id} .row-name`).click();
    await page.locator(`#d-${other.id}`).waitFor({ state: 'visible' });
    await layout(`${cat.key} 펼침`);
    if (ci === 0) {
      await page.locator(`#k-${other.id}`).scrollIntoViewIfNeeded();
      await shot('3-evidence-open');
    }
    await page.locator(`#k-${other.id} .row-name`).click();

    // 체크 → 그 자리에 입력칸 → 빈칸이 남은 채 복사하면 알림
    await page.locator(`#k-${other.id} input[type=checkbox]`).check();
    await page.locator(`#k-${g.id} input[type=checkbox]`).check();
    if (phone && !(await page.getByRole('button', { name: /첫 문단 보기 \(기준 2개\)/ }).count())) bad('막대의 기준 개수가 다름');
    await openSheet();
    await page.getByRole('button', { name: '문단 복사' }).locator('visible=true').click();
    await page.locator('.ms-ask:visible').waitFor();
    await layout(`${cat.key} 빈칸 알림`);
    if (ci === 0) await shot('4-blank-warning');
    if (await page.evaluate(() => window.__copied)) bad('빈칸이 남았는데 바로 복사됨');
    await page.getByRole('button', { name: '빈칸 채우기' }).locator('visible=true').click();
    await page.waitForFunction(() => document.activeElement?.id === 'product');

    // 상품명과 사양 입력 → 실시간 반영
    await page.locator('#product').fill('튼튼공');
    const values = [];
    for (const c of [g, other])
      for (const s of c.draft.slots) {
        const v = s.placeholder.replace(/^예:\s*/, '');
        await page.locator(`#s-${c.id}-${s.id}`).fill(v);
        values.push(v);
      }
    await layout(`${cat.key} 입력`);
    if (ci === 0 && phone) await shot('5-filling');
    await openSheet();
    const draft = await draftBox().innerText();
    for (const v of values) if (!draft.includes(v)) bad(`${cat.key}: 문단에 "${v}" 없음`);
    if (draft.split('튼튼공').length !== 2 || !draft.startsWith('튼튼공')) bad(`${cat.key}: 상품명이 첫머리에 한 번만 나오지 않음`);
    if (/[[\]{}]/.test(draft)) bad(`${cat.key}: 빈칸 표시가 남음`);
    await page.locator('.sentence:visible').first().click();
    const why = await page.locator('.ms-why:visible').innerText();
    if (!why.includes(g.name) || (g.evidence[0] && !why.includes(g.evidence[0].sentence))) bad(`${cat.key}: 문장 근거가 다름`);
    await page.getByRole('button', { name: '문단 복사' }).locator('visible=true').click();
    await page.getByText('복사했습니다').locator('visible=true').waitFor();
    if ((await page.evaluate(() => window.__copied)) !== draft) bad(`${cat.key}: 복사한 글이 문단과 다름`);
    log('복사:', draft);
    await layout(`${cat.key} 원고`);
    if (ci === 0) await shot('6-draft-copied');
    await closeSheet();

    // 새로 고침 뒤 유지, 지우기와 되돌리기
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('.bench input[type=checkbox]:checked').length === 2);
    if ((await page.locator('#product').inputValue()) !== '튼튼공') bad('새로 고침 뒤 상품명이 사라짐');
    await openSheet();
    await page.getByRole('button', { name: '모두 지우기' }).locator('visible=true').click();
    await page.getByRole('button', { name: '되돌리기' }).click();
    await page.waitForFunction(() => document.querySelectorAll('.bench input[type=checkbox]:checked').length === 2);

    // 기준 페이지 → 그 기준이 체크된 채 업종 페이지로
    const c3 = cat.criteria.filter((c) => c !== g && c !== other).at(-1);
    await page.goto(`${BASE}/c/${cat.key}/${c3.id}/`);
    await ready();
    await layout(`${cat.key}/${c3.id}`);
    for (const b of c3.brands) {
      const href = await page.locator('.links a', { hasText: b.name }).first().getAttribute('href');
      if (href !== b.genrank_url) bad(`브랜드 링크 ${b.name}: ${href}`);
    }
    await page.getByRole('link', { name: '이 기준으로 문단 만들기' }).click();
    await page.waitForURL(`**/c/${cat.key}/`);
    await page.locator(`#k-${c3.id} input[type=checkbox]:checked`).waitFor();
    await page
      .waitForFunction((id) => ((r) => r.top >= 0 && r.top < innerHeight)(document.getElementById(id).getBoundingClientRect()), `k-${c3.id}`, { timeout: 2000 })
      .catch(() => bad(`${cat.key}/${c3.id}: 체크한 기준이 화면에 안 보임`));
    if (ci === 0) {
      await page.goto(`${BASE}/c/${cat.key}/${g.id}/`);
      await ready();
      await layout(`${cat.key}/${g.id}`);
      await shot('7-criterion', true);
    }
  }
  await ctx.close();
}

/** 가로채지 않은 실제 클립보드로 한 번 더 확인한다. 클립보드는 하나라서 따로 돌린다 */
async function realClipboard() {
  const cat = cats[0];
  const ctx = await browser.newContext({ locale: 'ko-KR' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/c/${cat.key}/#pick=${cat.criteria[0].id}`);
  await page.locator('[data-testid=draft]:visible').waitFor();
  await page.getByRole('button', { name: '문단 복사' }).click();
  await page.getByRole('button', { name: '빈칸째 복사' }).click();
  await page.getByText('복사했습니다').waitFor();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  if (!clip.startsWith('[상품명]')) problems.push(`실제 클립보드 내용이 다름: ${clip.slice(0, 40)}`);
  console.log('- 실제 클립보드:', clip.slice(0, 50));
  await ctx.close();
}

try {
  await Promise.all([
    run('pc1280', { width: 1280, height: 860 }),
    run('m390', { width: 390, height: 844 }),
    run('m360', { width: 360, height: 780 }),
  ]);
  await realClipboard();
} catch (e) {
  problems.push(e.message);
} finally {
  await browser.close();
  server?.close();
}
console.log(problems.length ? `문제 ${problems.length}개:\n${problems.join('\n')}` : '문제 없음');
if (problems.length) process.exitCode = 1;
