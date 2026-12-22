// 저장된 답변에서 기준을 찾고 업종별 지표를 계산한다.
// 출력: reports/category-metrics.json (숫자와 짧은 근거 문장만), data/raw/derived/hits-{key}.json (확인용, 커밋 안 함)
import fs from 'node:fs';
import path from 'node:path';
import { loadAll } from './load.mjs';
import { DICTIONARY, SAFETY_RE } from './criteria.mjs';

// 문턱값
// "자주 나오는" = 업종 답변의 20% 이상에서 언급.
// "맡은 브랜드가 적은" = 그 기준을 말한 답변 가운데 브랜드와 같은 문장·항목에 묶인 답변이 절반 이하
//   (= AI가 이 기준을 말할 때 절반 이상은 특정 브랜드 없이 일반 조언으로만 말한다).
// 경과: 처음 정한 "서로 다른 브랜드 3개 이하"는 업종 단위에서 질문마다 브랜드가 달라 빈번 기준이 모두 5개를 넘어 가르지 못했다.
//   다음으로 1/3 이하를 써 봤더니 10개 업종 중 2곳에서만 1개씩 나와 비교가 안 됐다. 그래서 1/2을 주 기준으로, 1/3을 엄격 기준으로 함께 싣는다.
export const GAP_MIN_SHARE = 0.2;
export const GAP_MAX_TIED = 1 / 2;
export const GAP_MAX_TIED_STRICT = 1 / 3;

const PRICE_RE = /[0-9][0-9,.]*\s*(만\s*)?(천\s*)?원|\$\s?[0-9]|[0-9]\s*(달러|엔)\b|₩\s?[0-9]/;

export function clean(text) {
  return text
    .replace(/\[([^\]]*)\]\((https?:[^)]*)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[(\d+)\]/g, '')
    .replace(/\*\*/g, '');
}

function aliases(name) {
  const out = new Set([name]);
  const noParen = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  out.add(noParen);
  const words = noParen.split(/\s+/);
  if (words.length > 1 && words[0].length >= 2) out.add(words[0]);
  if (words.length > 2) out.add(words.slice(0, 2).join(' '));
  return [...out].filter((x) => x.length >= 2);
}

function brandsIn(line, ents) {
  const found = new Set();
  for (const e of ents) if (e.alias.some((al) => line.includes(al))) found.add(e.slug);
  return found;
}

const SUB_LABEL = /^\s*[-*•]?\s*(장점|단점|특징|추천 ?이유|추천 ?대상|추천|가격|고려 ?사항|대상|대표 ?제품|대표|주의|참고|모델|라인|소재)\s*[:：]/;

export function analyzeAnswer(a, dict) {
  const ents = a.entities.map((e) => ({ slug: e.slug, name: e.name, alias: aliases(e.name) }));
  const lines = clean(a.text).split('\n');
  const units = []; // { text, brands:Set }
  let context = new Set();
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const own = brandsIn(line, ents);
    const isHeading = /^\s*#/.test(line) || /^\s*\d+[.)]\s/.test(line) || /^[-*•]\s/.test(line);
    const isSub = /^\s{2,}[-*•]/.test(line) || SUB_LABEL.test(line);
    let item;
    if (isSub && !/^\s*#/.test(line)) {
      item = new Set([...own, ...context]);
    } else {
      item = own;
      if (isHeading) context = own; // 브랜드 없는 제목은 맥락을 끊는다
      else context = own.size ? own : context;
    }
    // 표 행이나 짧은 줄은 한 항목, 긴 문단은 문장으로 나눈다(브랜드는 항목 단위)
    const sentences = line.includes('|') ? [line] : line.split(/(?<=[.!?。]|[다요]\.)\s+/);
    for (const s of sentences) if (s.trim().length > 1) units.push({ text: s.trim(), brands: item });
  }
  const hits = {};
  for (const [id, c] of Object.entries(dict)) {
    for (const u of units) {
      if (c.re.test(u.text)) {
        (hits[id] ??= { brands: new Set(), sentences: [] });
        for (const b of u.brands) hits[id].brands.add(b);
        hits[id].sentences.push(u.text);
      }
    }
  }
  const text = clean(a.text);
  return {
    hits,
    units,
    price: PRICE_RE.test(text),
    safety: (text.match(new RegExp(SAFETY_RE, 'g')) || []).length > 0,
    brandMatched: ents.filter((e) => e.alias.some((al) => text.includes(al))).length,
    brandTotal: ents.length,
  };
}

function main() {
  const metrics = [];
  fs.mkdirSync('data/raw/derived', { recursive: true });
  for (const cat of loadAll()) {
    const dict = DICTIONARY[cat.key];
    const n = cat.answers.length;
    const perCrit = Object.fromEntries(Object.keys(dict).map((id) => [id, { answers: 0, tied: 0, brands: new Map(), examples: [], byModel: {} }]));
    let withCrit = 0, withPrice = 0, withSafety = 0, bm = 0, bt = 0, critSum = 0;
    const modelAnswers = {};
    const perAnswer = [];
    for (const a of cat.answers) {
      const r = analyzeAnswer(a, dict);
      const ids = Object.keys(r.hits);
      if (ids.length) withCrit++;
      critSum += ids.length;
      modelAnswers[a.model] = (modelAnswers[a.model] || 0) + 1;
      if (r.price) withPrice++;
      if (r.safety) withSafety++;
      bm += r.brandMatched; bt += r.brandTotal;
      for (const id of ids) {
        const pc = perCrit[id];
        pc.answers++;
        if (r.hits[id].brands.size) pc.tied++;
        pc.byModel[a.model] = (pc.byModel[a.model] || 0) + 1;
        for (const b of r.hits[id].brands) pc.brands.set(b, (pc.brands.get(b) || 0) + 1);
        if (pc.examples.length < 40) pc.examples.push({ slug: a.slug, model: a.model, week: a.week, sentence: r.hits[id].sentences[0], brandless: r.hits[id].brands.size === 0 });
      }
      perAnswer.push({ id: a.id, slug: a.slug, model: a.model, criteria: ids, price: r.price, safety: r.safety, evidence: Object.fromEntries(ids.map((id) => [id, r.hits[id].sentences.slice(0, 2)])) });
    }
    fs.writeFileSync(`data/raw/derived/hits-${cat.key}.json`, JSON.stringify(perAnswer, null, 2));
    const criteria = Object.entries(perCrit).map(([id, pc]) => ({
      id,
      name: dict[id].name,
      answers: pc.answers,
      share: +(pc.answers / n).toFixed(3),
      tied_answers: pc.tied,
      tied_share: pc.answers ? +(pc.tied / pc.answers).toFixed(3) : 0,
      brands: pc.brands.size,
      top_brands: [...pc.brands].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([s, c]) => `${s}:${c}`),
      gap: pc.answers / n >= GAP_MIN_SHARE && pc.tied / pc.answers <= GAP_MAX_TIED,
      gap_strict: pc.answers / n >= GAP_MIN_SHARE && pc.tied / pc.answers <= GAP_MAX_TIED_STRICT,
      by_model: pc.byModel,
      // 커밋되는 파일이므로 답변 원문은 빈틈 기준의 짧은 예시(브랜드 없는 문장 2개, 120자)만 남긴다.
      examples: (pc.answers / n >= GAP_MIN_SHARE && pc.tied / pc.answers <= GAP_MAX_TIED ? pc.examples.filter((e) => e.brandless).slice(0, 2) : []).map((e) => ({ ...e, sentence: e.sentence.slice(0, 120) })),
    })).sort((x, y) => y.answers - x.answers);
    const used = criteria.filter((c) => c.answers > 0);
    metrics.push({
      key: cat.key,
      name: cat.name,
      week: cat.week,
      questions: cat.questions.length,
      answers: n,
      with_criteria: withCrit,
      with_criteria_share: +(withCrit / n).toFixed(3),
      distinct_criteria: used.length,
      distinct_criteria_10pct: criteria.filter((c) => c.share >= 0.1).length,
      gap_criteria: criteria.filter((c) => c.gap).map((c) => c.id),
      gap_criteria_strict: criteria.filter((c) => c.gap_strict).map((c) => c.id),
      mean_criteria_per_answer: +(critSum / n).toFixed(2),
      model_answers: modelAnswers,
      price_share: +(withPrice / n).toFixed(3),
      safety_term_share: +(withSafety / n).toFixed(3),
      brand_name_match_rate: +(bm / bt).toFixed(3),
      criteria,
    });
  }
  fs.mkdirSync('reports', { recursive: true });
  fs.writeFileSync('reports/category-metrics.json', JSON.stringify({ thresholds: { GAP_MIN_SHARE, GAP_MAX_TIED, GAP_MAX_TIED_STRICT }, metrics }, null, 2));
  for (const m of metrics) {
    console.log(`${m.key.padEnd(26)} reason ${m.with_criteria_share} crit ${m.distinct_criteria}/${m.distinct_criteria_10pct}(>=10%) mean ${m.mean_criteria_per_answer} gaps ${m.gap_criteria.length} [${m.gap_criteria}] strict [${m.gap_criteria_strict}] price ${m.price_share} safety ${m.safety_term_share} brandmatch ${m.brand_name_match_rate}`);
    console.log('   ' + m.criteria.map((c) => `${c.id}:${c.answers}/t${c.tied_answers}`).join(' '));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve('scripts/extract.mjs')) main();
