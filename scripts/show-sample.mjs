// 확인용 표본 답변을 자동 추출 결과와 함께 보여 준다(사람이 읽고 표시하기 위한 도구).
import { loadCategory } from './load.mjs';
import { verificationSample } from './sample.mjs';
import { DICTIONARY } from './criteria.mjs';
import { analyzeAnswer, clean } from './extract.mjs';
const key = process.argv[2];
const cat = loadCategory(key);
const dict = DICTIONARY[key];
console.log('DICT: ' + Object.entries(dict).map(([id, c]) => `${id}=${c.name}`).join(', '));
verificationSample(cat).forEach((a, i) => {
  const r = analyzeAnswer(a, dict);
  const t = clean(a.text).replace(/\n\s*\n/g, '\n').replace(/[ \t]+/g, ' ').replace(/\(\s*\)/g, '');
  console.log(`\n=== #${i} ${a.slug} | ${a.model}\nQ: ${a.question}\nAUTO: ${Object.keys(r.hits).join(', ')} | price=${r.price}`);
  const seen = new Set();
  const body = t.split('\n').filter((l) => { const k = l.replace(/^[\s*-]+/, '').trim(); if (!k || k.startsWith('AI 답변으로 정확하지')) return false; if (seen.has(k)) return false; seen.add(k); return true; }).join('\n');
  console.log(body.slice(0, 2400));
});
