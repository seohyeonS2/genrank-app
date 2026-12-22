// data/raw/에 저장된 응답을 업종별 답변 목록으로 읽는다. 지역 질문과 은퇴 질문은 뺀다.
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES } from './categories.mjs';

const RAW = path.resolve('data/raw');

export function loadCategory(key) {
  const q = JSON.parse(fs.readFileSync(path.join(RAW, `questions-${key}.json`), 'utf8'));
  const questions = q.questions.filter((x) => x.status === 'active' && !x.region_id && !x.slug.includes('--'));
  const answers = [];
  let week = null;
  for (const question of questions) {
    const r = JSON.parse(fs.readFileSync(path.join(RAW, 'results', `${question.slug}.json`), 'utf8'));
    const names = Object.fromEntries(r.models.map((m) => [m.model_id, m.name]));
    week = r.week_start;
    for (const a of r.responses) {
      if (a.status !== 'ok') continue;
      answers.push({
        id: `${question.slug}|${a.model_id}`,
        category: key,
        slug: question.slug,
        question: question.text,
        model_id: a.model_id,
        model: names[a.model_id] || a.model_id,
        week: a.week_start,
        text: a.response_text,
        entities: a.entities,
        citations: a.citations,
      });
    }
  }
  return { key, name: q.category.name_ko, questions, answers, week };
}

export function loadAll() {
  return CATEGORIES.map(loadCategory);
}
