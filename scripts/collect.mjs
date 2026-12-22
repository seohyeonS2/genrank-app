// 업종 비교용 수집 스크립트.
// 후보 업종의 질문 목록과 최근 측정 주의 질문별 결과(답변 원문, 엔티티, 인용)를 받아 data/raw/에 저장한다.
// - 키는 저장소 밖 .env.local(GENRANK_ENV_FILE)에서 읽고 출력하지 않는다.
// - 이미 저장된 응답은 다시 받지 않는다.
// - 요청 간격 2.5초 이상, 429면 Retry-After를 따른다.
// - 일요일(KST)에는 실행하지 않는다.
// - 호출 예산: 한도 차감 단위(질문 목록 1회 = 1, /questions/results는 질문 수만큼) 합계 BUDGET 이하.
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES } from './categories.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const ENV_FILE = process.env.GENRANK_ENV_FILE || '.env.local';
const RAW = path.resolve('data/raw');
const LEDGER = path.join(RAW, 'calls.json');
const BUDGET = 150;
const MIN_GAP_MS = 2600;
const BATCH = 25; // /questions/results 한 번에 받을 질문 수

function kstNow() {
  return new Date(Date.now() + 9 * 3600 * 1000);
}
if (kstNow().getUTCDay() === 0) {
  console.error('일요일(KST)이라 실행하지 않는다.');
  process.exit(1);
}

function readKey() {
  const text = fs.readFileSync(ENV_FILE, 'utf8');
  const m = text.match(/^\s*GENRANK_API_KEY\s*=\s*"?([^"\r\n]+)"?\s*$/m);
  if (!m) throw new Error('GENRANK_API_KEY not found in env file');
  return m[1].trim();
}
const KEY = readKey();

fs.mkdirSync(RAW, { recursive: true });
const ledger = fs.existsSync(LEDGER)
  ? JSON.parse(fs.readFileSync(LEDGER, 'utf8'))
  : { requests: 0, quota_units: 0, log: [] };
function saveLedger() {
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
}

let lastCall = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(pathAndQuery, units) {
  if (ledger.quota_units + units > BUDGET) {
    throw new Error(`budget exceeded: used ${ledger.quota_units}, need ${units}, budget ${BUDGET}`);
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    const res = await fetch(BASE + pathAndQuery, { headers: { Authorization: `Bearer ${KEY}` } });
    ledger.requests += 1;
    const entry = {
      at: new Date().toISOString(),
      path: pathAndQuery.split('?')[0],
      status: res.status,
      quota_remaining: res.headers.get('x-quota-remaining'),
      minute_remaining: res.headers.get('x-ratelimit-remaining'),
    };
    if (res.status === 429 || res.status === 503) {
      const ra = Number(res.headers.get('retry-after') || 30);
      const body = await res.json().catch(() => ({}));
      entry.code = body.code;
      ledger.log.push(entry);
      saveLedger();
      if (body.code === 'QUOTA_EXCEEDED') throw new Error('QUOTA_EXCEEDED');
      console.log(`  ${res.status} ${body.code || ''}, waiting ${ra}s`);
      await sleep((ra + 1) * 1000);
      continue;
    }
    const body = await res.json();
    if (!res.ok) {
      entry.code = body.code;
      ledger.log.push(entry);
      saveLedger();
      throw new Error(`${res.status} ${body.code}: ${body.error}`);
    }
    ledger.quota_units += units;
    ledger.log.push(entry);
    saveLedger();
    return body;
  }
  throw new Error('too many retries');
}

function isRegional(q) {
  return Boolean(q.region_id) || q.slug.includes('--');
}

async function main() {
  const allQuestions = [];
  for (const key of CATEGORIES) {
    const file = path.join(RAW, `questions-${key}.json`);
    let body;
    if (fs.existsSync(file)) {
      body = JSON.parse(fs.readFileSync(file, 'utf8'));
    } else {
      console.log(`questions ${key}`);
      body = await get(`/categories/${key}/questions?language=ko&limit=200`, 1);
      fs.writeFileSync(file, JSON.stringify(body, null, 2));
    }
    const qs = body.questions.filter((q) => !isRegional(q) && q.status === 'active');
    console.log(`${key}: ${body.questions.length} listed, ${qs.length} national active`);
    for (const q of qs) allQuestions.push({ key, slug: q.slug });
  }

  const resultsDir = path.join(RAW, 'results');
  fs.mkdirSync(resultsDir, { recursive: true });
  const seen = new Set();
  const todo = [];
  for (const { slug } of allQuestions) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    if (!fs.existsSync(path.join(resultsDir, `${slug}.json`))) todo.push(slug);
  }
  console.log(`questions total ${seen.size}, to fetch ${todo.length}`);

  for (let i = 0; i < todo.length; i += BATCH) {
    const slugs = todo.slice(i, i + BATCH);
    console.log(`results batch ${i / BATCH + 1}: ${slugs.length}`);
    const body = await get(`/questions/results?language=ko&slugs=${slugs.map(encodeURIComponent).join(',')}`, slugs.length);
    for (const r of body.results) {
      fs.writeFileSync(path.join(resultsDir, `${r.question.slug}.json`), JSON.stringify(r, null, 2));
    }
    if (body.missing?.length) console.log('  missing:', body.missing.join(', '));
  }
  console.log(`done. requests ${ledger.requests}, quota units ${ledger.quota_units}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
