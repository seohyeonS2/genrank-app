// 체크한 기준의 draft_sentence 를 이어 붙여 첫 문단을 만든다. 숫자 계산은 하지 않는다.

/** 마지막 글자에 받침이 있는지. 한글이 아니면 null */
function hasBatchim(word: string): boolean | null {
  const ch = word.trim().slice(-1);
  if (!ch) return null;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(ch)) return '013678'.includes(ch); // 영(0) 일 삼 육 칠 팔
  if (/[a-zA-Z]/.test(ch)) return /[lmnLMN]/.test(ch); // 대략: 엘·엠·엔 소리
  return null;
}

const PAIRS: [string, string][] = [
  ['은', '는'],
  ['이', '가'],
  ['을', '를'],
  ['과', '와'],
];

/** {상품명} 다음의 조사(은/는, 이/가, 을/를, 과/와)를 상품명에 맞춘다 */
export function fillProductName(sentence: string, product: string): string {
  const name = product.trim();
  if (!name) return sentence;
  const b = hasBatchim(name);
  return sentence.replace(/\{상품명\}(은|는|이|가|을|를|과|와)?/g, (_m, josa?: string) => {
    if (!josa || b === null) return name + (josa ?? '');
    const pair = PAIRS.find((p) => p.includes(josa));
    if (!pair) return name + josa;
    return name + (b ? pair[0] : pair[1]);
  });
}

export function buildDraft(sentences: string[], product: string): string {
  return sentences.map((s) => fillProductName(s, product).trim()).join(' ');
}

/** 셀러가 채워야 할 {자리} 목록 */
export function placeholders(text: string): string[] {
  return Array.from(new Set(text.match(/\{[^{}]+\}/g) ?? []));
}
