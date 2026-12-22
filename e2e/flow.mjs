// 실제 브라우저(설치된 Chrome)로 홈 → 업종 → 체크 → 복사를 눌러 보고 스크린샷을 screenshots/ 에 남긴다.
// 사용: npm run build && node e2e/flow.mjs
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const PORT = 4173;
const BASE = `http://localhost:${PORT}`;
const server = await serve(PORT);
const browser = await chromium.launch({ channel: 'chrome' });
const log = (...a) => console.log('-', ...a);
const problems = [];

async function run(name, viewport, isMobile) {
  const ctx = await browser.newContext({ viewport, isMobile, hasTouch: isMobile, deviceScaleFactor: isMobile ? 2 : 1, locale: 'ko-KR' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${name} pageerror: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${name} ${r.status()}: ${r.url()}`));

  const overflow = async (label) => {
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (w[0] > w[1]) problems.push(`${name} ${label}: 가로 넘침 ${w[0]} > ${w[1]}`);
  };
  const smallTargets = async (label) => {
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main a, main button, main input, main summary, main label.check')]
        .filter((el) => !el.closest('figcaption') && !el.closest('.meta') && !el.closest('p'))
        .map((el) => ({ t: (el.textContent || el.getAttribute('type') || '').trim().slice(0, 30), r: el.getBoundingClientRect() }))
        .filter((x) => x.r.width > 0 && x.r.height < 44 && !(x.t === 'checkbox'))
        .map((x) => `${x.t}(${Math.round(x.r.height)}px)`),
    );
    if (small.length) problems.push(`${name} ${label}: 44px 미만 터치 대상 ${small.join(', ')}`);
  };

  await page.goto(`${BASE}/`);
  log(name, '홈 제목:', await page.locator('h1').innerText());
  await overflow('홈');
  await smallTargets('홈');
  await page.screenshot({ path: `screenshots/${name}-1-home.png`, fullPage: true });

  await page.getByRole('link', { name: /반려동물 장난감/ }).first().click();
  await page.waitForURL('**/c/products-pets-toys/');
  log(name, '업종 페이지:', await page.locator('h1').innerText());
  await overflow('업종');
  await smallTargets('업종');
  await page.screenshot({ path: `screenshots/${name}-2-category.png`, fullPage: true });

  await page.getByRole('link', { name: /바로 첫 문단 초안 만들기/ }).click();
  await page.getByLabel('상품명').fill('튼튼 공');
  await page.getByRole('checkbox', { name: /삼킴·파손 안전/ }).check();
  await page.getByRole('checkbox', { name: /내구성/ }).check();
  const draft = await page.locator('.draft-text').innerText();
  log(name, '초안:', draft);
  if (!draft.includes('튼튼 공은')) problems.push(`${name}: 상품명·조사 치환 실패: ${draft}`);
  if (draft.includes('혼자 놀 수')) problems.push(`${name}: 체크하지 않은 기준이 초안에 들어감`);
  await page.getByRole('button', { name: '문단 복사' }).click();
  await page.getByText('복사했습니다').waitFor();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  log(name, '클립보드:', clip);
  if (clip !== draft) problems.push(`${name}: 클립보드 내용이 초안과 다름`);
  await page.locator('.draft-out').evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await overflow('초안');
  await page.screenshot({ path: `screenshots/${name}-3-draft-copied.png`, fullPage: false });

  // 이 기기에만 저장: 새로 고침 뒤에도 체크가 남는지
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll('.check input:checked').length === 2);
  log(name, '새로 고침 뒤 체크 유지:', await page.locator('.check input:checked').count(), '개, 상품명', await page.getByLabel('상품명').inputValue());

  await page.goto(`${BASE}/c/products-pets-toys/swallow/`);
  await overflow('기준');
  await smallTargets('기준');
  await page.screenshot({ path: `screenshots/${name}-4-criterion.png`, fullPage: true });
  await ctx.close();
}

try {
  await run('desktop', { width: 1280, height: 860 }, false);
  await run('mobile', { width: 360, height: 780 }, true);
} finally {
  await browser.close();
  server.close();
}
console.log(problems.length ? `문제 ${problems.length}개:\n${problems.join('\n')}` : '문제 없음');
