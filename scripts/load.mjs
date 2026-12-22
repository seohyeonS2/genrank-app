// data/raw/에 저장된 응답을 업종별·주별 답변 목록으로 읽는다. 지역 질문과 은퇴 질문은 뺀다.
// 저장 위치: data/raw/weeks/{week}/{slug}.json. 업종 비교 때 받은 data/raw/results/{slug}.json(2026-12-20 주)도 읽는다.
import fs from 'node:fs';
import path from 'node:path';
import { RAW, isNational } from './config.mjs';

export function readQuestions(key) {
  const q = JSON.parse(fs.readFileSync(path.join(RAW, `questions-${key}.json`), 'utf8'));
  return { name: q.category.name_ko, questions: q.questions.filter(isNational) };
}

export function resultFile(slug, week) {
  const w = path.join(RAW, 'weeks', week, `${slug}.json`);
  if (fs.existsSync(w)) return w;
  const legacy = path.join(RAW, 'results', `${slug}.json`);
  if (fs.existsSync(legacy) && JSON.parse(fs.readFileSync(legacy, 'utf8')).week_start === week) return legacy;
  return null;
}

// 저장된 결과 중 가장 최근 측정 주
export function latestStoredWeek(slugs) {
  const weeks = new Set();
  const wdir = path.join(RAW, 'weeks');
  if (fs.existsSync(wdir)) for (const w of fs.readdirSync(wdir)) if (slugs.every((s) => fs.existsSync(path.join(wdir, w, `${s}.json`)))) weeks.add(w);
  const legacy = slugs.map((s) => path.join(RAW, 'results', `${s}.json`));
  if (legacy.every((f) => fs.existsSync(f))) {
    const ws = new Set(legacy.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).week_start));
    if (ws.size === 1) weeks.add([...ws][0]);
  }
  return [...weeks].sort().pop() || null;
}

// week의 답변을 읽는다. 질문 하나라도 그 주 결과가 없으면 null.
export function loadCategory(key, week) {
  const { name, questions } = readQuestions(key);
  const answers = [];
  const models = new Map();
  let methodology = null;
  for (const question of questions) {
    const file = resultFile(question.slug, week);
    if (!file) return null;
    const r = JSON.parse(fs.readFileSync(file, 'utf8'));
    methodology = r.methodology_version;
    for (const m of r.models) if (!models.has(m.model_id)) models.set(m.model_id, m.name);
    for (const a of r.responses) {
      if (a.status !== 'ok') continue;
      answers.push({
        id: `${question.slug}|${a.model_id}`,
        category: key,
        slug: question.slug,
        question: r.question?.text || question.text,
        model_id: a.model_id,
        model: models.get(a.model_id) || a.model_id,
        week: a.week_start,
        text: a.response_text,
        entities: a.entities,
        citations: a.citations || [],
      });
    }
  }
  return { key, name, week, methodology, questions, answers, models };
}
