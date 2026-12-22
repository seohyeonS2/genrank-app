// 체크한 기준의 template 에 셀러가 적은 사양을 넣어 첫 문단을 만든다. 숫자 계산은 하지 않는다.
import type { Draft, Slot } from './types';

export type Part = { kind: 'text' | 'value' | 'blank'; text: string; slot?: string };

export const PRODUCT = '상품명';

const JONG_L = 8;
const UNIT_FINAL: [RegExp, number][] = [
  [/(cm|mm|km|m|ml|l|%|w|v|mah)$/i, 0], // 미터, 리터, 퍼센트, 와트, 볼트, 암페어시
  [/(kg|g)$/i, 16], // 그램
];

/** 마지막 소리의 받침 번호. 0이면 받침 없음, 알 수 없으면 null */
function finalSound(word: string): number | null {
  const w = word.trim().replace(/\s*\([^()]*\)$/, '').replace(/[\s"'”’)\].,]+$/, '');
  const ch = w.slice(-1);
  if (!ch) return null;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  if (/[0-9]/.test(ch)) return [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][Number(ch)]; // 영 일 이 삼 사 오 육 칠 팔 구
  if (/\d\s*[a-z%]+$/i.test(w)) for (const [re, f] of UNIT_FINAL) if (re.test(w)) return f;
  if (/[a-z]/i.test(ch)) return /[lr]/i.test(ch) ? JONG_L : /[mn]/i.test(ch) ? 16 : 0;
  if (ch === '%') return 0;
  return null;
}

// [받침 있을 때, 없을 때]
const PAIRS: [string, string][] = [
  ['으로', '로'],
  ['이라', '라'],
  ['이니', '니'],
  ['이며', '며'],
  ['이나', '나'],
  ['은', '는'],
  ['이', '가'],
  ['을', '를'],
  ['과', '와'],
];
const JOSA = PAIRS.flat().sort((a, b) => b.length - a.length).join('|');

function josaFor(word: string, josa: string): string {
  const pair = PAIRS.find((p) => p.includes(josa));
  const f = finalSound(word);
  if (!pair || f === null) return josa;
  if (pair[1] === '로') return f === 0 || f === JONG_L ? '로' : '으로';
  // "120cm이니"처럼 한글이 아닌 말 뒤에서는 '이'를 살리는 편이 자연스럽다
  if (pair[0].startsWith('이') && pair[0].length === 2 && !/[가-힣]$/.test(word.trim())) return pair[0];
  return f === 0 ? pair[1] : pair[0];
}

/** 같은 질문(이름·예시까지 같은 칸)은 기준이 달라도 한 번만 적으면 되도록 값을 함께 쓴다 */
export const slotKey = (s: Slot) => `${s.id}|${s.label}|${s.placeholder}`;

export const exampleValue = (s: Slot) => s.placeholder.replace(/^예:\s*/, '');

/** 기준 하나의 문장을 조각으로 나눈다. product 를 주면(빈 문자열 포함) 문장 앞에 상품명을 붙인다 */
export function sentenceParts(draft: Draft, valueOf: (s: Slot) => string, product?: string): Part[] {
  const out: Part[] = [];
  const re = new RegExp(`\\{([^{}]+)\\}((?:${JOSA})(?=[\\s,.]|$))?`, 'g');
  if (product !== undefined) {
    const name = product.trim();
    // "겉감은 {소재}…"처럼 주어가 따로 있으면 "상품의 겉감은", 아니면 "상품은 …"
    const head = draft.template.split('{')[0].trimEnd();
    const josa = /[은는]$/.test(head) ? '의' : josaFor(name || PRODUCT, '은');
    out.push(name ? { kind: 'value', text: name, slot: PRODUCT } : { kind: 'blank', text: PRODUCT, slot: PRODUCT });
    out.push({ kind: 'text', text: `${josa} ` });
  }
  let last = 0;
  for (const m of draft.template.matchAll(re)) {
    if (m.index > last) out.push({ kind: 'text', text: draft.template.slice(last, m.index) });
    last = m.index + m[0].length;
    const slot = draft.slots.find((s) => s.id === m[1]);
    const value = slot ? valueOf(slot).trim() : '';
    out.push(value ? { kind: 'value', text: value, slot: m[1] } : { kind: 'blank', text: slot?.label ?? m[1], slot: m[1] });
    if (m[2]) out.push({ kind: 'text', text: value ? josaFor(value, m[2]) : m[2] });
  }
  if (last < draft.template.length) out.push({ kind: 'text', text: draft.template.slice(last) });
  return out;
}

export const partsText = (parts: Part[]) => parts.map((p) => (p.kind === 'blank' ? `[${p.text}]` : p.text)).join('');
