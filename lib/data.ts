// 빌드할 때 한 번 읽는다. public/data/ 가 있으면 실제 데이터, 없으면 fixtures/ 의 가짜 데이터를 쓴다.
// 실제 index.json이 있는데 업종 파일이 없으면 가짜로 채우지 않고 "파일 없음"으로 보여 준다.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CategoryData, IndexData, Source } from './types';

const ROOT = process.cwd();
const REAL_DIR = join(ROOT, 'public', 'data');
const FIXTURE_DIR = join(ROOT, 'fixtures');

function readJson<T>(path: string): T | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return null;
  }
}

export function loadIndex(): { source: Source; data: IndexData | null } {
  const real = readJson<IndexData>(join(REAL_DIR, 'index.json'));
  if (real) return { source: 'real', data: real };
  const fake = readJson<IndexData>(join(FIXTURE_DIR, 'index.json'));
  if (fake) return { source: 'fixture', data: fake };
  return { source: 'missing', data: null };
}

export function loadCategory(key: string): { source: Source; data: CategoryData | null } {
  if (!/^[a-z0-9-]+$/.test(key)) return { source: 'missing', data: null };
  const idx = loadIndex();
  if (idx.source === 'real') {
    const real = readJson<CategoryData>(join(REAL_DIR, `${key}.json`));
    return real ? { source: 'real', data: real } : { source: 'missing', data: null };
  }
  if (idx.source === 'fixture') {
    const fake = readJson<CategoryData>(join(FIXTURE_DIR, `${key}.json`));
    return fake ? { source: 'fixture', data: fake } : { source: 'missing', data: null };
  }
  return { source: 'missing', data: null };
}

export function categoryKeys(): string[] {
  return loadIndex().data?.categories.map((c) => c.key) ?? [];
}

export function criterionParams(): { key: string; criterion: string }[] {
  const out: { key: string; criterion: string }[] = [];
  for (const key of categoryKeys()) {
    const c = loadCategory(key).data;
    for (const cr of c?.criteria ?? []) out.push({ key, criterion: cr.id });
  }
  return out;
}

export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const BUILD_DATE = new Date().toISOString().slice(0, 10);
/** 측정 주 시작일에서 이 일수가 지나면 "오래된 측정 주"로 알린다 */
export const STALE_AFTER_DAYS = 14;

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function modelName(c: CategoryData, id: string): string {
  return c.models.find((m) => m.model_id === id)?.name ?? id;
}
