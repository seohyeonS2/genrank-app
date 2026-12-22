// 홈과 og 이미지에 보여 줄 완성 문단. 문장 틀과 근거는 실제 데이터, 상품명과 사양은 예시다.
import { loadCategory, loadIndex } from './data';
import { exampleValue, sentenceParts, type Part } from './draft';
import type { CategoryData, Criterion } from './types';

const PICK = { key: 'products-pets-toys', product: '바우 고무공', with: 'durability' };

export function homeExample(): { cat: CategoryData; lead: Criterion; sentences: Part[][] } | null {
  const keys = loadIndex().data?.categories.map((c) => c.key) ?? [];
  for (const key of [PICK.key, ...keys]) {
    const cat = loadCategory(key).data;
    const lead = cat?.criteria.find((c) => c.gap && c.evidence.length > 0) ?? cat?.criteria.find((c) => c.evidence.length > 0);
    if (!cat || !lead) continue;
    const second = cat.criteria.find((c) => c.id === PICK.with && c !== lead) ?? cat.criteria.find((c) => c !== lead);
    const product = key === PICK.key ? PICK.product : `우리 ${cat.name} 상품`;
    return {
      cat,
      lead,
      sentences: [lead, ...(second ? [second] : [])].map((c, i) => sentenceParts(c.draft, exampleValue, i === 0 ? product : undefined)),
    };
  }
  return null;
}
