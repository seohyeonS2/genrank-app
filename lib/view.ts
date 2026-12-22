// 업종 파일에서 작업 화면(브라우저)이 쓰는 만큼만 추려 넘긴다.
import { modelName, weekText } from './format';
import type { CategoryData, Criterion, Draft, Evidence } from './types';

export type QuoteView = { model: string; question: string; sentence: string; url: string; source: string | null };
export type RowView = {
  id: string;
  name: string;
  summary: string;
  answers: number;
  tied: number;
  gap: boolean;
  week: string;
  models: { name: string; answers: number; of: number }[];
  quotes: QuoteView[];
  draft: Draft;
};

export const quoteView = (ev: Evidence, cat: CategoryData): QuoteView => ({
  model: modelName(cat, ev.model_id),
  question: ev.question_text,
  sentence: ev.sentence,
  url: ev.genrank_url,
  source: ev.source_url,
});

export const rowView = (c: Criterion, cat: CategoryData): RowView => ({
  id: c.id,
  name: c.name,
  summary: c.summary,
  answers: c.answers,
  tied: c.tied_answers,
  gap: c.gap,
  week: weekText(c, cat),
  models: c.by_model.map((m) => ({ name: modelName(cat, m.model_id), answers: m.answers, of: m.of })),
  quotes: c.evidence.map((e) => quoteView(e, cat)),
  draft: c.draft,
});
