// 주간 갱신의 첫 단계: GenRank에 새 측정 주가 나왔는지 /runs 한 번으로 확인한다(호출 1회).
// - 키는 환경 변수 GENRANK_API_KEY에서만 읽고 출력하지 않는다.
// - 결과를 GITHUB_OUTPUT(있으면)에 changed=true|false, latest=YYYY-MM-DD 로 남긴다.
// - 일요일(KST)에는 부르지 않고 changed=false 로 끝낸다(일요일은 한도가 줄고 측정이 도는 날이다).
// - FORCE=1 이면 측정 주가 같아도 changed=true 로 둔다(수동 점검용).
import fs from 'node:fs';
import path from 'node:path';

const out = (k, v) => {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
  console.log(`${k}=${v}`);
};

const current = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.resolve('public/data/index.json'), 'utf8')).week_start || null;
  } catch {
    return null;
  }
})();
console.log(`stored week: ${current}`);
out('stored', current ?? '');

const sundayKst = new Date(Date.now() + 9 * 3600 * 1000).getUTCDay() === 0;
if (sundayKst) {
  console.log('일요일(KST)이라 API를 부르지 않습니다.');
  out('changed', 'false');
  out('latest', current ?? '');
  process.exit(0);
}

const key = process.env.GENRANK_API_KEY;
if (!key) {
  console.error('GENRANK_API_KEY is not set');
  process.exit(1);
}

const res = await fetch('https://www.genrank.com/api/v2/runs?language=ko&weeks=2', { headers: { Authorization: `Bearer ${key}` } });
const body = await res.json().catch(() => ({}));
console.log(`/runs: HTTP ${res.status}, quota remaining ${res.headers.get('x-quota-remaining')}`);
if (!res.ok) {
  console.error(`runs failed: ${body.code || ''}`);
  process.exit(1);
}
const latest =
  (body.runs || [])
    .filter((r) => r.status === 'completed' && r.scope !== 'regional' && (!r.language || r.language === 'ko'))
    .map((r) => r.week_start)
    .sort()
    .pop() || null;
console.log(`latest completed week: ${latest}`);
if (!latest) {
  console.error('no completed run');
  process.exit(1);
}
const force = process.env.FORCE === '1' || process.env.FORCE === 'true';
out('changed', String(force || latest !== current));
out('latest', latest);
