// contract.md "데이터 계약 v1"과 같은 모양. 화면은 이 값을 그대로 보여 주고 숫자를 새로 계산하지 않는다.
export type Evidence = {
  model_id: string;
  question_slug: string;
  question_text: string;
  sentence: string;
  genrank_url: string;
  source_url: string | null;
};

export type PriceExample = { model_id: string; question_slug: string; text: string; genrank_url: string };

export type Criterion = {
  id: string;
  name: string;
  summary: string;
  answers: number;
  share: number;
  previous_answers: number | null;
  tied_share: number | null;
  gap: boolean;
  by_model: { model_id: string; answers: number; of: number }[];
  brands: { slug: string; name: string; answers: number; genrank_url: string }[];
  evidence: Evidence[];
  price_examples: PriceExample[];
  draft_sentence: string;
};

export type Finding = { title: string; body: string; evidence: Evidence[] };

export type CategoryData = {
  key: string;
  name: string;
  genrank_url: string;
  week_start: string | null;
  previous_week: string | null;
  methodology_version: string | null;
  /** 데이터 쪽이 추가한 값. 없으면 undefined */
  previous_methodology_version?: string | null;
  answers_total: number;
  models: { model_id: string; name: string; answers: number }[];
  thresholds: { min_share: number; max_tied_share: number; note: string } | null;
  criteria: Criterion[];
  findings: Finding[];
};

export type IndexCategory = {
  key: string;
  name: string;
  questions: number;
  answers: number;
  criteria_count: number;
  gap_count: number;
  genrank_url: string;
};

export type IndexData = {
  generated_at: string;
  week_start: string | null;
  methodology_version: string | null;
  categories: IndexCategory[];
};

/** real: public/data 의 실제 데이터, fixture: fixtures/ 의 가짜 데이터, missing: 파일 없음 */
export type Source = 'real' | 'fixture' | 'missing';
