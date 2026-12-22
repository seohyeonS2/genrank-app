// 저장된 원자료(data/raw/)로 화면용 JSON(public/data/)을 만든다. API는 부르지 않는다.
// 계약: docs/contract.md v2 (index.json, {key}.json)
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES, OUT, MIN_SHARE, MAX_TIED_SHARE, THRESHOLD_NOTE, categoryUrl, entityUrl, questionUrl, weekBefore } from './config.mjs';
import { loadCategory, latestStoredWeek, readQuestions } from './load.mjs';
import { DICTIONARY } from './criteria.mjs';
import { analyzeAnswer, PRICE_RE } from './analyze.mjs';
import { garbageReason, normSentence, evidenceRe, blockedReason, fitReason, focusCount } from './evidence.mjs';
import { DRAFTS } from './drafts.mjs';

const QUOTE_MAX = 120;
const round = (x, d = 3) => +x.toFixed(d);
const pct = (x) => `${Math.round(x * 100)}%`;

// 인용문: 목록 기호를 떼고 120자 안으로 줄인다(기준 표현이 들어가도록 자른다).
function quote(text, re) {
  // 표 한 줄은 칸을 ' · '로 잇는다
  if (/^\s*\|/.test(text)) text = text.split('|').map((x) => x.trim()).filter(Boolean).join(' · ');
  let t = text
    .replace(/^[#\s]*(?:\d+[.)]|[-*•①-⑩])?\s*/, '')
    .replace(/^(특징|주요 특징|장점|단점|참고|고려 ?사항|추천 이유|추천 대상)\s*[:：]\s*/, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s*_]+$/, '')
    .trim();
  if (t.length <= QUOTE_MAX) return t;
  const m = re ? t.match(re) : null;
  const at = m ? m.index : 0;
  let start = Math.max(0, at - 40);
  if (start > 0) {
    const sp = t.lastIndexOf(' ', start + 10);
    if (sp > start - 10 && sp < at) start = sp + 1;
  }
  const room = QUOTE_MAX - (start > 0 ? 1 : 0) - 1;
  let body = t.slice(start, start + room);
  const sp = body.lastIndexOf(' ');
  if (sp > room - 15) body = body.slice(0, sp);
  return `${start > 0 ? '…' : ''}${body.trim()}…`;
}

function cleanUrl(u) {
  if (!u) return null;
  try {
    const url = new URL(u);
    for (const k of [...url.searchParams.keys()]) if (/^utm_/.test(k)) url.searchParams.delete(k);
    return url.toString();
  } catch {
    return null;
  }
}

// 근거로 쓸 만한 문장인지: 제목·질문·되묻기·너무 짧은 문장은 뺀다.
function usable(u) {
  const t = u.text.replace(/^[#\s]*(?:\d+[.)]|[-*•])?\s*/, '');
  if (u.listing || /^\s*#/.test(u.raw)) return false;
  if (t.length < 20) return false;
  if (/[?？]\s*$|알려 ?주(시|세)|좁혀 ?드릴|추천해 ?드릴|말씀해/.test(t)) return false;
  if (/[:：]\s*$/.test(t)) return false;
  // 정보 출처·확인 당부 문장은 근거로 쓰지 않는다
  if (/구매 전에?|다시 확인|확인하시는|확인해 보세요|검색 시점|검색 결과 기준|정보는 주로|가져온 것|출처는/.test(t)) return false;
  return true;
}

// 근거 문장 점수: 고르는 법을 말하는 문장, 알맞은 길이를 앞에 둔다(같은 입력이면 같은 결과).
function score(u, re) {
  const t = u.text;
  let s = 0;
  if (/확인하|고르|골라|보세요|살펴|따져|중요|필요|좋습니다|좋아요|권장|피하|주의|위험/.test(t)) s += 2;
  const len = quote(t, re).length;
  if (len >= 30 && len <= 110) s += 1;
  if (/[A-Za-z]{6,}/.test(t.replace(/[A-Z]{2,}|https?\S+/g, ''))) s -= 1; // 한국어 문장 속 낯선 영단어
  return s;
}

function evidenceItem(a, u, re) {
  return {
    model_id: a.model_id,
    question_slug: a.slug,
    question_text: a.question,
    sentence: quote(u.text, re),
    genrank_url: questionUrl(a.slug),
    source_url: cleanUrl(u.sources[0]),
  };
}

// 같은 답변에서 두 문장을 고르지 않는다
function onePerAnswer(list) {
  const seen = new Set();
  return list.filter((x) => !seen.has(x.a.id) && seen.add(x.a.id));
}

// 여러 AI에서 고르게 뽑는다(정해진 순서라 다시 돌려도 같다).
function pickSpread(cands, n, modelOrder, re) {
  if (re) cands = cands.map((c, i) => ({ c, i, s: score(c.u, re) })).sort((x, y) => y.s - x.s || x.i - y.i).map((x) => x.c);
  const byModel = new Map(modelOrder.map((m) => [m, []]));
  for (const c of cands) (byModel.get(c.a.model_id) ?? byModel.set(c.a.model_id, []).get(c.a.model_id)).push(c);
  const out = [];
  const usedQ = new Set();
  for (let pass = 0; out.length < n && pass < 10; pass++) {
    for (const list of byModel.values()) {
      if (out.length >= n) break;
      if (!list.length) continue;
      const fresh = list.findIndex((c) => !usedQ.has(c.a.slug));
      const i = fresh >= 0 ? fresh : 0;
      const [c] = list.splice(i, 1);
      usedQ.add(c.a.slug);
      out.push(c);
    }
  }
  return out;
}

function analyzeWeek(cat) {
  const dict = DICTIONARY[cat.key];
  const per = Object.fromEntries(Object.keys(dict).map((id) => [id, { answers: 0, tied: 0, byModel: {}, brands: new Map(), cands: [], tiedCands: [], prices: [] }]));
  const modelAnswers = {};
  for (const a of cat.answers) {
    modelAnswers[a.model_id] = (modelAnswers[a.model_id] || 0) + 1;
    const r = analyzeAnswer(a, dict);
    for (const [id, h] of Object.entries(r.hits)) {
      const p = per[id];
      p.answers++;
      if (h.tied) p.tied++;
      p.byModel[a.model_id] = (p.byModel[a.model_id] || 0) + 1;
      for (const slug of h.brands) {
        const e = a.entities.find((x) => x.slug === slug);
        const b = p.brands.get(slug) || { slug, name: e?.name || slug, answers: 0 };
        b.answers++;
        p.brands.set(slug, b);
      }
      // 근거 후보: 쓸 만한 문장을 모두 둔다(고를 때 찌꺼기·표현·중복을 거른다)
      for (const u of h.units.filter(usable)) (u.brands.size || u.product ? p.tiedCands : p.cands).push({ a, u });
      // 가격 예시: 기준 문장 자체에 가격이 있거나, 같은 항목(제목)에 있는 가격 문장
      const titles = new Set(h.units.map((u) => u.title).filter(Boolean));
      const price = h.units.find((u) => PRICE_RE.test(u.text) && usable(u)) || r.prices.find((u) => u.title && titles.has(u.title) && usable(u));
      if (price) p.prices.push({ a, u: price });
    }
  }
  return { per, modelAnswers };
}

function buildCategory({ key, name }) {
  const slugs = readQuestions(key).questions.map((q) => q.slug);
  const week = latestStoredWeek(slugs);
  const cur = loadCategory(key, week);
  const prevWeek = weekBefore(week);
  const prev = loadCategory(key, prevWeek);
  const dict = DICTIONARY[key];
  const n = cur.answers.length;
  const { per, modelAnswers } = analyzeWeek(cur);
  const prevPer = prev ? analyzeWeek(prev).per : null;
  const modelOrder = [...cur.models.keys()];

  const criteria = Object.entries(per)
    .filter(([, p]) => p.answers > 0)
    .map(([id, p]) => {
      const share = p.answers / n;
      const tiedShare = p.tied / p.answers;
      const c = dict[id];
      const draft = DRAFTS[key]?.[id];
      if (!draft) throw new Error(`draft missing: ${key}/${id}`);
      return {
        id,
        name: c.name,
        summary: c.summary,
        answers: p.answers,
        share: round(share),
        previous_answers: prevPer ? prevPer[id].answers : null,
        tied_answers: p.tied,
        tied_share: round(tiedShare),
        gap: share >= MIN_SHARE && tiedShare <= MAX_TIED_SHARE,
        by_model: modelOrder.map((m) => ({ model_id: m, answers: p.byModel[m] || 0, of: modelAnswers[m] || 0 })),
        brands: [...p.brands.values()].sort((x, y) => y.answers - x.answers || x.name.localeCompare(y.name, 'ko')).slice(0, 5).map((b) => ({ ...b, genrank_url: entityUrl(b.slug) })),
        evidence: [],
        price_examples: pickSpread(p.prices, 3, modelOrder).map(({ a, u }) => ({ model_id: a.model_id, question_slug: a.slug, text: quote(u.text, PRICE_RE), genrank_url: questionUrl(a.slug) })),
        draft,
      };
    })
    .sort((x, y) => y.share - x.share || x.id.localeCompare(y.id));

  // 근거: 많이 나온 기준부터 고르고, 한 번 쓴 문장은 다른 기준에 쓰지 않는다.
  const used = new Set();
  const evOk = (id) => (x) => {
    const re = evidenceRe(key, id, dict[id].re);
    const q = quote(x.u.text, re);
    return !garbageReason(q) && !fitReason(key, id, q, dict) && !blockedReason(key, id, q);
  };
  // 다른 기준과 덜 겹치는 문장을 먼저(같은 점수면 원래 순서)
  const focused = (id, list) => {
    const re = evidenceRe(key, id, dict[id].re);
    return list.map((x, i) => ({ x, i, f: focusCount(key, id, quote(x.u.text, re), dict), s: score(x.u, re) })).sort((p, q) => p.f - q.f || q.s - p.s || p.i - q.i).map((y) => y.x);
  };
  for (const c of criteria) {
    const re = evidenceRe(key, c.id, dict[c.id].re);
    const fresh = (x) => evOk(c.id)(x) && !used.has(normSentence(quote(x.u.text, re)));
    // 브랜드 없이 말한 문장을 먼저, 모자라면 브랜드와 묶인 문장
    const picks = onePerAnswer(pickSpread(focused(c.id, per[c.id].cands.filter(fresh)), 6, modelOrder)).slice(0, 3);
    if (picks.length < 3) {
      const more = onePerAnswer(pickSpread(focused(c.id, per[c.id].tiedCands.filter((x) => fresh(x) && !picks.some((y) => y.a.id === x.a.id))), 6, modelOrder));
      picks.push(...more.slice(0, 3 - picks.length));
    }
    c.evidence = picks.map(({ a, u }) => evidenceItem(a, u, re));
    for (const e of c.evidence) used.add(normSentence(e.sentence));
  }

  const modelName = (id) => cur.models.get(id) || id;
  const findings = [];
  // 1) 빈 기준 후보: 자주 나오지만 브랜드와 덜 묶인 기준
  for (const c of criteria.filter((x) => x.gap).slice(0, 2)) {
    findings.push({
      title: `‘${c.name}’ — 답변 ${pct(c.share)}에 나오지만 특정 브랜드·제품과 함께 나온 답변은 ${pct(c.tied_share)}`,
      body: `이번 측정 주 ${n}개 답변 가운데 ${c.answers}개가 이 기준을 말했습니다. 그중 ${c.tied_answers}개만 같은 항목에서 브랜드나 제품을 함께 들었고, 나머지는 일반적인 고르는 법으로만 말했습니다.`,
      evidence: c.evidence.slice(0, 2),
    });
  }
  // 2) AI마다 차이가 큰 기준
  const spread = criteria
    .filter((c) => c.share >= MIN_SHARE)
    .map((c) => {
      const rates = c.by_model.filter((m) => m.of > 0).map((m) => ({ ...m, rate: m.answers / m.of }));
      const hi = rates.reduce((x, y) => (y.rate > x.rate ? y : x));
      const lo = rates.reduce((x, y) => (y.rate < x.rate ? y : x));
      return { c, hi, lo, diff: hi.rate - lo.rate };
    })
    .sort((x, y) => y.diff - x.diff || y.c.share - x.c.share)[0];
  if (spread && spread.diff >= 0.5 && findings.length < 3) {
    const { c, hi, lo } = spread;
    const ev = pickSpread(per[c.id].cands.concat(per[c.id].tiedCands).filter((x) => x.a.model_id === hi.model_id).filter(evOk(c.id)), 1, modelOrder, evidenceRe(key, c.id, dict[c.id].re))[0];
    findings.push({
      title: `‘${c.name}’ 언급은 AI마다 크게 다르다 — ${modelName(hi.model_id)} ${hi.answers}/${hi.of}, ${modelName(lo.model_id)} ${lo.answers}/${lo.of}`,
      body: `같은 질문 ${hi.of}개에 대한 답변을 비교했습니다. 어떤 AI에서 상품이 추천되는지에 따라 상세페이지에서 먼저 보여 줄 기준이 달라질 수 있습니다.`,
      evidence: ev ? [evidenceItem(ev.a, ev.u, evidenceRe(key, c.id, dict[c.id].re))] : [],
    });
  }
  // 3) 지난주와 차이가 큰 기준
  if (prev && findings.length < 3) {
    // '후기·평점'은 답변이 정보 출처(리뷰 기사, 구매평)를 밝히는 문장에도 걸려 주간 변화의 근거로 약하다. 빼고 본다.
    const moved = criteria
      .filter((c) => c.id !== 'reviews' && c.previous_answers !== null && Math.max(c.answers, c.previous_answers) / n >= MIN_SHARE)
      .map((c) => ({ c, d: c.answers - c.previous_answers }))
      .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
    if (moved && Math.abs(moved.d) >= 6) {
      const { c, d } = moved;
      const ev = pickSpread(per[c.id].cands.concat(per[c.id].tiedCands).filter(evOk(c.id)), 1, modelOrder, evidenceRe(key, c.id, dict[c.id].re))[0];
      findings.push({
        title: `‘${c.name}’ 언급 답변이 지난주 ${c.previous_answers}개에서 이번 주 ${c.answers}개로 ${d > 0 ? '늘었다' : '줄었다'}`,
        body: `같은 질문 ${cur.questions.length}개를 ${prevWeek} 주와 ${week} 주에 비교한 값입니다(지난주 답변 ${prev.answers.length}개, 이번 주 ${n}개). 한 주 차이라 일시적인 변화일 수 있습니다.`,
        evidence: ev ? [evidenceItem(ev.a, ev.u, evidenceRe(key, c.id, dict[c.id].re))] : [],
      });
    }
  }

  return {
    key,
    name,
    genrank_url: categoryUrl(key),
    week_start: week,
    previous_week: prev ? prevWeek : null,
    methodology_version: cur.methodology,
    previous_methodology_version: prev ? prev.methodology : null,
    answers_total: n,
    models: modelOrder.map((m) => ({ model_id: m, name: modelName(m), answers: modelAnswers[m] || 0 })),
    thresholds: { min_share: MIN_SHARE, max_tied_share: MAX_TIED_SHARE, note: THRESHOLD_NOTE },
    criteria,
    findings,
    _questions: cur.questions.length,
  };
}

// 내용이 같으면 generated_at을 바꾸지 않는다(다시 돌려도 diff가 생기지 않게).
function writeIfChanged(file, data) {
  const strip = (o) => JSON.stringify({ ...o, generated_at: undefined });
  if (fs.existsSync(file)) {
    const old = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (strip(old) === strip(data)) return false;
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  return true;
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const built = CATEGORIES.map(buildCategory);
  const now = new Date().toISOString();
  for (const b of built) {
    const { _questions, ...data } = b;
    const changed = writeIfChanged(path.join(OUT, `${b.key}.json`), data);
    console.log(`${b.key}: ${b.criteria.length} criteria, ${b.criteria.filter((c) => c.gap).length} gap, ${b.findings.length} findings, previous_week ${b.previous_week}${changed ? '' : ' (unchanged)'}`);
  }
  const indexFile = path.join(OUT, 'index.json');
  const index = {
    generated_at: now,
    week_start: built[0].week_start,
    methodology_version: built[0].methodology_version,
    categories: built.map((b) => ({
      key: b.key,
      name: b.name,
      questions: b._questions,
      answers: b.answers_total,
      criteria_count: b.criteria.length,
      gap_count: b.criteria.filter((c) => c.gap).length,
      genrank_url: b.genrank_url,
    })),
    // 주간 갱신이 마지막으로 확인한 결과. 새 주 수집이 실패하면 scripts/mark-refresh.mjs가 stale로 바꾼다.
    refresh: { measured_week: built[0].week_start, checked_at: now, status: 'ok' },
  };
  if (fs.existsSync(indexFile)) {
    // 내용이 같으면 시각을 바꾸지 않는다(다시 돌려도 diff가 생기지 않게)
    const old = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
    const strip = (o) => JSON.stringify({ ...o, generated_at: 0, refresh: { ...o.refresh, checked_at: 0 } });
    if (strip(old) === strip(index)) {
      index.generated_at = old.generated_at;
      index.refresh.checked_at = old.refresh.checked_at;
    }
  }
  fs.writeFileSync(indexFile, JSON.stringify(index, null, 2) + '\n');
}

main();
