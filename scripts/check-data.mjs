// public/data/ 의 화면용 JSON이 계약(docs/contract.md v2)을 지키는지 검사한다.
// - 계약의 필드가 모두 있는지(모르는 값은 null, 없는 목록은 []), 타입과 개수 제한
// - 인용(근거 문장, 가격 예시) 120자 이하
// - GenRank 링크 형식(카테고리 /c/{key}, 브랜드 /e/{slug 인코딩}, 질문 /q/{slug})
// - 숫자끼리 맞는지(share = answers / answers_total, tied_share = tied_answers / answers, gap = 문턱값 판정, 정렬)
// - 근거 문장(v2): 찌꺼기(ID·마크다운·주소·이모지) 없음, 그 기준의 근거용 표현이 들어 있음, 한 업종 안에서 기준 사이 중복 없음,
//   사람이 뺀 문장(BLOCKED) 없음. 규칙은 scripts/evidence.mjs
// - 초안 틀(v2 draft): 상품명 자리 없음, {사양} 같은 일반 이름 금지, 슬롯 0~3개, template의 {슬롯}과 slots가 정확히 맞음, 단정 표현 없음
// - index.json refresh(measured_week, checked_at, status)
import fs from 'node:fs';
import path from 'node:path';
import { garbageReason, fitReason, blockedReason, normSentence } from './evidence.mjs';
import { DICTIONARY } from './criteria.mjs';

const DIR = path.resolve(process.argv[2] || 'public/data');
const BASE = 'https://www.genrank.com/ko-kr';
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

const isDate = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));
const isInt = (x) => Number.isInteger(x) && x >= 0;
const isRate = (x) => typeof x === 'number' && x >= 0 && x <= 1;
const isStr = (x) => typeof x === 'string' && x.trim().length > 0;
const isUrl = (x) => { try { return ['http:', 'https:'].includes(new URL(x).protocol); } catch { return false; } };
const catUrl = (key) => `${BASE}/c/${key}`;
const entUrl = (slug) => `${BASE}/e/${encodeURIComponent(slug)}`;
const qUrl = (slug) => `${BASE}/q/${encodeURIComponent(slug)}`;

function fields(where, obj, spec) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return err(where, 'not an object');
  for (const [k, test] of Object.entries(spec)) {
    if (!(k in obj)) err(where, `missing field "${k}"`);
    else if (!test(obj[k])) err(where, `bad value for "${k}": ${JSON.stringify(obj[k])?.slice(0, 80)}`);
  }
  for (const k of Object.keys(obj)) if (!(k in spec)) warnings.push(`${where}: extra field "${k}"`);
}

const arr = (max, min = 0) => (x) => Array.isArray(x) && x.length >= min && x.length <= max;
const nullOr = (t) => (x) => x === null || t(x);
const quoteOk = (x) => isStr(x) && x.length <= 120;

function checkEvidence(where, e, modelIds) {
  fields(where, e, {
    model_id: (x) => modelIds.has(x),
    question_slug: isStr,
    question_text: isStr,
    sentence: quoteOk,
    genrank_url: isStr,
    source_url: nullOr(isUrl),
  });
  if (e?.question_slug && e.genrank_url !== qUrl(e.question_slug)) err(where, `genrank_url should be ${qUrl(e.question_slug)}`);
}

// 근거 없는 효능·안전·인증 단정 표현
const CLAIM = /무독성|안전합니다|안전한 소재|인증(을 )?받|예방|치료|효과가|줄여 ?줍|막아 ?줍|녹슬지 않|깨지지 않|보장|최고|1위/;

function checkDraft(cw, dr) {
  const t = dr.template;
  const holes = [...t.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);
  if (holes.some((h) => /상품명|사양|product|spec/.test(h))) err(cw, `draft template has a generic or product-name slot: ${holes.join(', ')}`);
  if (dr.slots.length > 3) err(cw, 'draft has more than 3 slots');
  const ids = dr.slots.map((x) => x?.id);
  dr.slots.forEach((x, j) =>
    fields(`${cw} draft.slots[${j}]`, x, {
      id: (v) => /^[a-z][a-z0-9_]*$/.test(v),
      label: isStr,
      placeholder: (v) => isStr(v) && v.startsWith('예:'),
      required: (v) => typeof v === 'boolean',
    }),
  );
  if (new Set(ids).size !== ids.length) err(cw, 'draft slot ids repeat');
  const want = [...new Set(holes)].sort().join(',');
  if (want !== [...ids].sort().join(',')) err(cw, `draft template slots {${want}} != slots [${ids.join(',')}]`);
  const sentences = t.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length < 1 || sentences.length > 2) err(cw, `draft template should be 1~2 sentences, got ${sentences.length}`);
  if (!/[.!?]$/.test(t.trim())) err(cw, 'draft template should end a sentence');
  if (CLAIM.test(t)) err(cw, `draft template makes a claim: ${t.match(CLAIM)[0]}`);
  for (const x of dr.slots) if (x && CLAIM.test(`${x.label} ${x.placeholder}`) && !/인증|시험/.test(x.label)) err(cw, `draft slot ${x.id} makes a claim`);
}

function checkCategory(file, indexEntry) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const w = path.basename(file);
  fields(w, d, {
    key: (x) => x === indexEntry.key,
    name: isStr,
    genrank_url: (x) => x === catUrl(indexEntry.key),
    week_start: isDate,
    previous_week: nullOr(isDate),
    methodology_version: isStr,
    previous_methodology_version: nullOr(isStr),
    answers_total: (x) => isInt(x) && x > 0,
    models: arr(20, 1),
    thresholds: (x) => x && typeof x === 'object',
    criteria: arr(100, 1),
    findings: arr(3, 1),
  });
  const modelIds = new Set((d.models || []).map((m) => m.model_id));
  (d.models || []).forEach((m, i) => fields(`${w} models[${i}]`, m, { model_id: isStr, name: isStr, answers: isInt }));
  const sumModels = (d.models || []).reduce((s, m) => s + (m.answers || 0), 0);
  if (sumModels !== d.answers_total) err(w, `models answers sum ${sumModels} != answers_total ${d.answers_total}`);
  fields(`${w} thresholds`, d.thresholds, { min_share: isRate, max_tied_share: isRate, note: isStr });
  if (d.previous_week && d.week_start && d.previous_week >= d.week_start) err(w, 'previous_week must be before week_start');

  let lastShare = Infinity;
  const ids = new Set();
  const seenSentences = new Map();
  (d.criteria || []).forEach((c, i) => {
    const cw = `${w} criteria[${i}:${c?.id}]`;
    fields(cw, c, {
      id: (x) => /^[a-z][a-z-]*$/.test(x),
      name: isStr,
      summary: isStr,
      answers: isInt,
      share: isRate,
      previous_answers: d.previous_week === null ? (x) => x === null : isInt,
      tied_answers: (x) => isInt(x) && x <= c.answers,
      tied_share: isRate,
      gap: (x) => typeof x === 'boolean',
      by_model: arr(20, 1),
      brands: arr(5),
      evidence: arr(3),
      price_examples: arr(3),
      draft: (x) => x && typeof x === 'object' && isStr(x.template) && Array.isArray(x.slots),
    });
    if (ids.has(c.id)) err(cw, 'duplicate id');
    ids.add(c.id);
    if (c.share > lastShare) err(cw, 'criteria not sorted by share desc');
    lastShare = c.share;
    if (Math.abs(c.answers / d.answers_total - c.share) > 0.0006) err(cw, `share ${c.share} != answers/answers_total`);
    if (isInt(c.tied_answers) && c.answers > 0 && Math.abs(c.tied_answers / c.answers - c.tied_share) > 0.0006) err(cw, `tied_share ${c.tied_share} != tied_answers/answers`);
    if (c.answers > d.answers_total) err(cw, 'answers > answers_total');
    const gap = c.share >= d.thresholds.min_share && c.tied_share <= d.thresholds.max_tied_share;
    if (gap !== c.gap) err(cw, `gap ${c.gap} disagrees with thresholds`);
    (c.by_model || []).forEach((m, j) => {
      fields(`${cw} by_model[${j}]`, m, { model_id: (x) => modelIds.has(x), answers: isInt, of: isInt });
      if (m.answers > m.of) err(`${cw} by_model[${j}]`, 'answers > of');
      const mm = d.models.find((x) => x.model_id === m.model_id);
      if (mm && mm.answers !== m.of) err(`${cw} by_model[${j}]`, `of ${m.of} != model answers ${mm.answers}`);
    });
    const byModelSum = (c.by_model || []).reduce((s, m) => s + m.answers, 0);
    if (byModelSum !== c.answers) err(cw, `by_model sum ${byModelSum} != answers ${c.answers}`);
    (c.brands || []).forEach((b, j) => {
      fields(`${cw} brands[${j}]`, b, { slug: isStr, name: isStr, answers: (x) => isInt(x) && x <= c.answers, genrank_url: isStr });
      if (b.slug && b.genrank_url !== entUrl(b.slug)) err(`${cw} brands[${j}]`, `genrank_url should be ${entUrl(b.slug)}`);
    });
    (c.evidence || []).forEach((e, j) => {
      checkEvidence(`${cw} evidence[${j}]`, e, modelIds);
      if (!isStr(e?.sentence)) return;
      const ew = `${cw} evidence[${j}]`;
      const g = garbageReason(e.sentence);
      if (g) err(ew, `${g}: ${e.sentence.slice(0, 60)}`);
      const dict = DICTIONARY[d.key];
      if (dict?.[c.id]) {
        const f = fitReason(d.key, c.id, e.sentence, dict);
        if (f) err(ew, `${f}: ${e.sentence.slice(0, 60)}`);
      } else err(cw, 'criterion not in dictionary');
      const b = blockedReason(d.key, c.id, e.sentence);
      if (b) err(ew, `blocked (${b})`);
      const n = normSentence(e.sentence);
      if (seenSentences.has(n)) err(ew, `same sentence as ${seenSentences.get(n)}`);
      else seenSentences.set(n, c.id);
    });
    if (c.answers > 0 && !(c.evidence || []).length) err(cw, 'no evidence');
    (c.price_examples || []).forEach((p, j) => {
      fields(`${cw} price_examples[${j}]`, p, { model_id: (x) => modelIds.has(x), question_slug: isStr, text: quoteOk, genrank_url: isStr });
      if (p.question_slug && p.genrank_url !== qUrl(p.question_slug)) err(`${cw} price_examples[${j}]`, 'bad genrank_url');
    });
    if ('draft_sentence' in c) err(cw, 'draft_sentence was removed in contract v2');
    if (c.draft && isStr(c.draft.template)) checkDraft(cw, c.draft);
  });
  (d.findings || []).forEach((f, i) => {
    const fw = `${w} findings[${i}]`;
    fields(fw, f, { title: isStr, body: isStr, evidence: arr(3, 1) });
    (f.evidence || []).forEach((e, j) => checkEvidence(`${fw} evidence[${j}]`, e, modelIds));
  });
  // index와 맞는지
  if (indexEntry.answers !== d.answers_total) err(`index ${d.key}`, 'answers != answers_total');
  if (indexEntry.criteria_count !== (d.criteria || []).length) err(`index ${d.key}`, 'criteria_count mismatch');
  if (indexEntry.gap_count !== (d.criteria || []).filter((c) => c.gap).length) err(`index ${d.key}`, 'gap_count mismatch');
  return d;
}

const indexFile = path.join(DIR, 'index.json');
if (!fs.existsSync(indexFile)) {
  console.error(`missing ${indexFile}`);
  process.exit(1);
}
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
fields('index.json', index, {
  generated_at: (x) => isStr(x) && !Number.isNaN(Date.parse(x)) && x.includes('T'),
  week_start: isDate,
  methodology_version: isStr,
  categories: arr(10, 1),
  refresh: (x) => x && typeof x === 'object',
});
fields('index.json refresh', index.refresh, {
  measured_week: isDate,
  checked_at: (x) => isStr(x) && !Number.isNaN(Date.parse(x)) && x.includes('T'),
  status: (x) => x === 'ok' || x === 'stale',
});
if (index.refresh?.measured_week && index.refresh.measured_week !== index.week_start) err('index.json refresh', 'measured_week != week_start');
let quotes = 0;
for (const [i, c] of (index.categories || []).entries()) {
  fields(`index.json categories[${i}]`, c, {
    key: (x) => /^[a-z0-9-]+$/.test(x),
    name: isStr,
    questions: (x) => isInt(x) && x > 0,
    answers: (x) => isInt(x) && x > 0,
    criteria_count: isInt,
    gap_count: isInt,
    genrank_url: (x) => x === catUrl(c.key),
  });
  const file = path.join(DIR, `${c.key}.json`);
  if (!fs.existsSync(file)) { err('index.json', `missing ${c.key}.json`); continue; }
  const d = checkCategory(file, c);
  if (d.week_start !== index.week_start) err(`${c.key}.json`, 'week_start differs from index');
  for (const cr of d.criteria || []) quotes += (cr.evidence || []).length + (cr.price_examples || []).length;
}
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.json') && f !== 'index.json' && !(index.categories || []).some((c) => `${c.key}.json` === f)) warnings.push(`${f}: not listed in index.json`);

for (const x of warnings) console.log(`warn  ${x}`);
for (const x of errors) console.log(`error ${x}`);
console.log(`check:data ${errors.length ? 'FAILED' : 'ok'} — ${(index.categories || []).length} categories, ${quotes} quotes checked, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
