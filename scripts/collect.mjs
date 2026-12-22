// 수집: 필요한 원자료가 data/raw/에 없을 때만 GenRank API를 부른다.
// - 키는 환경 변수 GENRANK_API_KEY, 없으면 .env.local(위치는 GENRANK_ENV_FILE)에서 읽고 출력하지 않는다.
// - 요청 간격 2.6초, 429면 Retry-After를 따른다. 일요일(KST)에는 부르지 않는다.
// - 호출은 data/raw/calls.json에 남긴다. 이번 작업(라벨 TASK) 예산은 BUDGET회다.
//
// 받는 것
// 1) 업종별 질문 목록   GET /categories/{key}/questions?language=ko&limit=200          (1회 = 1)
// 2) 최근 측정 주 결과   GET /questions/results?language=ko&slugs=...                   (질문 수만큼)
// 3) 지난 측정 주 결과   GET /questions/{slug}/results?language=ko&week=YYYY-MM-DD       (질문마다 1)
// 4) --refresh 일 때만 새 측정 주가 있는지 확인   GET /runs?language=ko&weeks=2       (1)
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES, RAW, weekBefore } from './config.mjs';
import { readQuestions, resultFile, latestStoredWeek } from './load.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const ENV_FILE = process.env.GENRANK_ENV_FILE || path.resolve('.env.local');
const LEDGER = path.join(RAW, 'calls.json');
const TASK = process.env.GENRANK_TASK || 'data-v1';
const BUDGET = Number(process.env.GENRANK_BUDGET || 120);
const MIN_GAP_MS = 2600;
const REFRESH = process.argv.includes('--refresh');

const isSundayKst = () => new Date(Date.now() + 9 * 3600 * 1000).getUTCDay() === 0;

fs.mkdirSync(RAW, { recursive: true });
const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { requests: 0, quota_units: 0, log: [] };
const saveLedger = () => fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
const taskCalls = () => ledger.log.filter((e) => e.task === TASK).length;

let key = null;
function readKey() {
  if (key) return key;
  if (process.env.GENRANK_API_KEY) return (key = process.env.GENRANK_API_KEY.trim());
  if (!fs.existsSync(ENV_FILE)) throw new Error('GENRANK_API_KEY is not set (copy .env.example to .env.local)');
  const text = fs.readFileSync(ENV_FILE, 'utf8');
  const m = text.match(/^\s*GENRANK_API_KEY\s*=\s*"?([^"\r\n]+)"?\s*$/m);
  if (!m) throw new Error('GENRANK_API_KEY not found in env file');
  key = m[1].trim();
  return key;
}

let lastCall = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 실패해도 본문을 돌려준다(404 등은 호출한 쪽이 판단한다)
async function get(pathAndQuery, units = 1) {
  if (isSundayKst()) throw new Error('일요일(KST)에는 API를 부르지 않는다.');
  if (taskCalls() + 1 > BUDGET) throw new Error(`budget exceeded: ${taskCalls()} calls used of ${BUDGET} (${TASK})`);
  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    const res = await fetch(BASE + pathAndQuery, { headers: { Authorization: `Bearer ${readKey()}` } });
    ledger.requests += 1;
    const entry = {
      at: new Date().toISOString(),
      task: TASK,
      path: pathAndQuery.split('?')[0],
      query: pathAndQuery.includes('week=') ? pathAndQuery.match(/week=[0-9-]+/)[0] : undefined,
      status: res.status,
      quota_remaining: res.headers.get('x-quota-remaining'),
      minute_remaining: res.headers.get('x-ratelimit-remaining'),
    };
    const body = await res.json().catch(() => ({}));
    if (res.ok) ledger.quota_units += units;
    if (!res.ok) entry.code = body.code;
    ledger.log.push(entry);
    saveLedger();
    if (res.status === 429 || res.status === 503) {
      if (body.code === 'QUOTA_EXCEEDED') throw new Error('QUOTA_EXCEEDED');
      const ra = Number(res.headers.get('retry-after') || 30);
      console.log(`  ${res.status} ${body.code || ''}, waiting ${ra}s`);
      await sleep((ra + 1) * 1000);
      continue;
    }
    return { status: res.status, body };
  }
  throw new Error('too many retries');
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

async function ensureQuestions() {
  for (const { key: cat } of CATEGORIES) {
    const file = path.join(RAW, `questions-${cat}.json`);
    if (fs.existsSync(file)) continue;
    console.log(`questions ${cat}`);
    const { status, body } = await get(`/categories/${cat}/questions?language=ko&limit=200`);
    if (status !== 200) throw new Error(`questions ${cat}: ${status} ${body.code}`);
    writeJson(file, body);
  }
}

async function latestCompletedWeek() {
  const { status, body } = await get('/runs?language=ko&weeks=2');
  if (status !== 200) throw new Error(`runs: ${status} ${body.code}`);
  const done = (body.runs || []).filter((r) => r.status === 'completed' && (!r.language || r.language === 'ko')).map((r) => r.week_start).sort();
  return done.pop() || null;
}

async function ensureLatest(slugs, week) {
  const todo = slugs.filter((s) => !resultFile(s, week));
  for (let i = 0; i < todo.length; i += 25) {
    const batch = todo.slice(i, i + 25);
    console.log(`results ${week}: ${batch.length} questions`);
    const { status, body } = await get(`/questions/results?language=ko&slugs=${batch.map(encodeURIComponent).join(',')}`, batch.length);
    if (status !== 200) throw new Error(`results: ${status} ${body.code}`);
    for (const r of body.results) writeJson(path.join(RAW, 'weeks', r.week_start, `${r.question.slug}.json`), r);
  }
}

// 지난 측정 주. 받을 수 없으면 이유를 data/raw/weeks/{week}/_status.json 에 남기고 멈춘다.
async function ensurePrevious(slugs, prev) {
  const statusFile = path.join(RAW, 'weeks', prev, '_status.json');
  if (fs.existsSync(statusFile)) {
    const st = JSON.parse(fs.readFileSync(statusFile, 'utf8'));
    if (st.available === false) {
      console.log(`previous week ${prev}: unavailable (${st.reason}), not retrying`);
      return;
    }
  }
  const todo = slugs.filter((s) => !resultFile(s, prev));
  for (const slug of todo) {
    console.log(`results ${prev}: ${slug}`);
    const { status, body } = await get(`/questions/${encodeURIComponent(slug)}/results?language=ko&week=${prev}`);
    if (status !== 200 || body.week_start !== prev) {
      const reason = status !== 200 ? `HTTP ${status} ${body.code || ''}`.trim() : `asked week ${prev}, got ${body.week_start}`;
      writeJson(statusFile, { available: false, reason, slug, checked_at: new Date().toISOString() });
      console.log(`previous week ${prev}: unavailable (${reason})`);
      return;
    }
    writeJson(path.join(RAW, 'weeks', prev, `${slug}.json`), body);
  }
  writeJson(statusFile, { available: true, checked_at: new Date().toISOString() });
}

async function main() {
  await ensureQuestions();
  const slugs = CATEGORIES.flatMap(({ key: cat }) => readQuestions(cat).questions.map((q) => q.slug));
  let week = latestStoredWeek(slugs);
  if (REFRESH || !week) {
    const latest = await latestCompletedWeek();
    if (latest && latest !== week) {
      await ensureLatest(slugs, latest);
      week = latest;
    }
  }
  if (!week) throw new Error('no stored week');
  await ensurePrevious(slugs, weekBefore(week));
  console.log(`week ${week}, previous ${weekBefore(week)}. calls this task (${TASK}): ${taskCalls()} / ${BUDGET}`);
}

// 필요한 파일이 다 있으면 키도 읽지 않고 끝낸다.
function nothingToDo() {
  if (REFRESH) return false;
  if (!CATEGORIES.every(({ key: cat }) => fs.existsSync(path.join(RAW, `questions-${cat}.json`)))) return false;
  const slugs = CATEGORIES.flatMap(({ key: cat }) => readQuestions(cat).questions.map((q) => q.slug));
  const week = latestStoredWeek(slugs);
  if (!week) return false;
  const prev = weekBefore(week);
  const st = path.join(RAW, 'weeks', prev, '_status.json');
  return fs.existsSync(st) && (JSON.parse(fs.readFileSync(st, 'utf8')).available === false || slugs.every((s) => resultFile(s, prev)));
}

if (nothingToDo()) {
  console.log('collect: raw data complete, no API calls.');
} else {
  main().catch((e) => {
    console.error(`collect: ${e.message}`);
    process.exit(1);
  });
}
