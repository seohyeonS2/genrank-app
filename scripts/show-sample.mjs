// 확인용 표본 답변을 자동 추출 결과와 함께 보여 준다(사람이 읽고 표시하기 위한 도구).
// 사용: node scripts/show-sample.mjs <업종 key> [week]
import { loadCategory, latestStoredWeek, readQuestions } from './load.mjs';
import { verificationSample } from './sample.mjs';
import { DICTIONARY } from './criteria.mjs';
import { analyzeAnswer, clean } from './analyze.mjs';
const key = process.argv[2];
const week = process.argv[3] || latestStoredWeek(readQuestions(key).questions.map((q) => q.slug));
const cat = loadCategory(key, week);
const dict = DICTIONARY[key];
console.log('DICT: ' + Object.entries(dict).map(([id, c]) => `${id}=${c.name}`).join(', '));
verificationSample(cat).forEach((a, i) => {
  const r = analyzeAnswer(a, dict);
  const t = clean(a.text).replace(/\n\s*\n/g, '\n').replace(/[ \t]+/g, ' ');
  console.log(`\n=== #${i} ${a.slug} | ${a.model}\nQ: ${a.question}\nAUTO: ${Object.keys(r.hits).join(', ')} | price=${r.prices.length > 0}`);
  console.log(t.slice(0, 2400));
});
