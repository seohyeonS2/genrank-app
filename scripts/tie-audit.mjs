// 브랜드 묶임 판정 점검용 표본을 뽑는다(사람이 읽고 판정하기 위한 도구).
// 사용: node scripts/tie-audit.mjs untied|newly-tied [개수] [시드]
//   untied: v2에서 "안 묶임"인 기준 문장을 무작위로 뽑는다.
//   newly-tied: v1에서는 안 묶였는데 v2에서 묶인 문장(과하게 묶었는지 보기 위함).
// 판정 결과는 verification/tie-audit-v2.json 에 적는다.
import { CATEGORIES } from './config.mjs';
import { loadCategory, latestStoredWeek, readQuestions } from './load.mjs';
import { DICTIONARY } from './criteria.mjs';
import { analyzeAnswer } from './analyze.mjs';
import { hash } from './sample.mjs';

const mode = process.argv[2] || 'untied';
const size = Number(process.argv[3] || 60);
let seed = Number(process.argv[4] || 20261222) >>> 0;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

const pool = [];
for (const { key } of CATEGORIES) {
  const week = latestStoredWeek(readQuestions(key).questions.map((q) => q.slug));
  const cat = loadCategory(key, week);
  const dict = DICTIONARY[key];
  for (const a of cat.answers) {
    const v2 = analyzeAnswer(a, dict, 'v2');
    const v1 = analyzeAnswer(a, dict, 'v1');
    for (const [id, h] of Object.entries(v2.hits)) {
      for (const u of h.units) {
        const tied = u.brands.size > 0 || u.product;
        if (mode === 'untied' && tied) continue;
        if (mode === 'newly-tied') {
          if (!tied) continue;
          const old = v1.units.find((x) => x.text.includes(u.text.slice(0, 25)) || u.text.includes(x.text.slice(0, 25)));
          if (!old || old.brands.size) continue;
        }
        pool.push({ key, id, a, u });
      }
    }
  }
}
// 같은 문장이 여러 기준에 걸리면 한 번만
const seen = new Set();
const uniq = pool.filter((p) => { const k = p.a.id + p.u.text; if (seen.has(k)) return false; seen.add(k); return true; });
const picked = [];
while (picked.length < size && uniq.length) picked.push(uniq.splice(Math.floor(rnd() * uniq.length), 1)[0]);
console.log(`pool ${seen.size}, picked ${picked.length}`);
picked.forEach(({ key, id, a, u }, i) => {
  const lines = a.text.split('\n').filter((x) => x.trim());
  const li = lines.findIndex((x) => x.includes(u.raw.slice(0, 20)));
  const ctx = lines.slice(Math.max(0, li - 3), li).map((x) => x.replace(/\]\([^)]*\)/g, ']').slice(0, 80)).join(' ⏎ ');
  console.log(`#${i} ${key.replace('products-', '')}/${id} [${a.model}] ${a.slug} title=${u.title ? u.title.slice(0, 30) : '-'} brands=${[...u.brands].join(',') || '-'} product=${u.product}`);
  console.log(`   CTX: ${ctx}`);
  console.log(`   >> ${u.text.slice(0, 200)}`);
});
