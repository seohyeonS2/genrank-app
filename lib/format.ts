// 화면 문구를 만드는 순수 함수. 서버와 브라우저 양쪽에서 쓴다.
import type { CategoryData, Criterion } from './types';

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function modelName(c: CategoryData, id: string): string {
  return c.models.find((m) => m.model_id === id)?.name ?? id;
}

/** '2026-12-20' → '12월 20일' */
export function koDay(date: string | null | undefined): string {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(date ?? '');
  return m ? `${Number(m[1])}월 ${Number(m[2])}일` : '알 수 없음';
}

/** ISO 시각을 한국 날짜로 */
export function koDayFromIso(iso: string): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? '알 수 없음' : koDay(new Date(t + 9 * 3600 * 1000).toISOString());
}

export function weekText(c: Criterion, cat: CategoryData): string {
  if (!cat.previous_week || c.previous_answers === null) return '지난주 기록은 없습니다.';
  if (c.previous_answers === c.answers) return `지난주에도 ${c.previous_answers}개였습니다.`;
  return `지난주 ${c.previous_answers}개에서 이번 주 ${c.answers}개로 ${c.answers > c.previous_answers ? '늘었습니다' : '줄었습니다'}.`;
}
