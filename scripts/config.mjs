// 업종, 경로, 문턱값. 화면용 JSON과 수집 스크립트가 함께 쓴다.
import path from 'node:path';

// 주인이 고른 업종 3개(2026-12-22). 이름은 화면에 그대로 쓴다.
export const CATEGORIES = [
  { key: 'products-pets-toys', name: '반려동물 장난감' },
  { key: 'products-home-storage', name: '수납·정리' },
  { key: 'products-fashion-luggage', name: '캐리어' },
];

export const RAW = path.resolve('data/raw');
export const OUT = path.resolve('public/data');
export const GENRANK = 'https://www.genrank.com/ko-kr';

// 빈 기준 후보 문턱값(업종 비교 작업에서 실제 답변을 보고 정했다)
// - 업종 답변의 20% 이상에서 그 기준이 나온다.
// - 그 기준을 말한 답변 가운데, 기준 문장이 브랜드·제품 항목과 묶인 답변이 절반 이하다.
export const MIN_SHARE = 0.2;
export const MAX_TIED_SHARE = 0.5;
export const THRESHOLD_NOTE =
  '답변의 20% 이상에서 나오고, 그 기준을 말한 답변 가운데 특정 브랜드·제품 설명과 함께 나온 답변이 절반 이하인 기준을 빈 기준 후보로 표시합니다. 잘 팔린다는 뜻은 아닙니다.';

export const categoryUrl = (key) => `${GENRANK}/c/${key}`;
export const entityUrl = (slug) => `${GENRANK}/e/${encodeURIComponent(slug)}`;
export const questionUrl = (slug) => `${GENRANK}/q/${encodeURIComponent(slug)}`;

export function isNational(q) {
  return q.status === 'active' && !q.region_id && !q.slug.includes('--');
}

// 측정 주(일요일, YYYY-MM-DD)에서 n주 앞
export function weekBefore(week, n = 1) {
  const d = new Date(`${week}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7 * n);
  return d.toISOString().slice(0, 10);
}
