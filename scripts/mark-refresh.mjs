// index.json의 refresh 상태를 적는다(API는 부르지 않는다).
//   node scripts/mark-refresh.mjs stale   새 측정 주가 나왔는데 수집·생성·검사가 실패했을 때. 지난 데이터는 그대로 둔다.
//   node scripts/mark-refresh.mjs ok      지금 데이터가 최신임을 확인했을 때
import fs from 'node:fs';
import path from 'node:path';

const status = process.argv[2];
if (!['ok', 'stale'].includes(status)) {
  console.error('usage: node scripts/mark-refresh.mjs ok|stale');
  process.exit(1);
}
const file = path.resolve('public/data/index.json');
const index = JSON.parse(fs.readFileSync(file, 'utf8'));
index.refresh = { measured_week: index.week_start, checked_at: new Date().toISOString(), status };
fs.writeFileSync(file, JSON.stringify(index, null, 2) + '\n');
console.log(`refresh: ${JSON.stringify(index.refresh)}`);
