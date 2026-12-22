// 답변 하나를 문장 단위로 나누고, 기준 사전과 맞춰 본다.
// 각 문장에는 "브랜드·제품과 묶였는지"를 붙인다.
//
// 묶임 판정 v2 (2026-12-22, 업종 비교 보고서 3절의 오분류를 고친 것)
// - v1은 같은 줄에 엔티티 이름이 있거나, 브랜드 줄 아래의 하위 불릿·"장점:" 같은 라벨 줄일 때만 묶었다.
//   그래서 제목 줄(#### 제품명)에만 브랜드가 있고 그 아래 문단에서 설명하는 경우,
//   그리고 엔티티 목록에 없는 제품의 설명이 "안 묶임"으로 잡혔다(표본 86문장 중 24개, 약 28%).
// - v2는 같은 항목 블록의 제목 줄까지 본다.
//   1) 제목(#), 굵은 글씨만 있는 줄은 블록을 연다. 블록 안의 문단·불릿은 제목 줄의 브랜드를 물려받는다.
//   2) 제목 바로 아래가 상품 링크 목록이면 그 제목은 제품 이름으로 본다(엔티티 목록에 없어도 묶임).
//   3) 번호·불릿 항목은 그 줄의 브랜드를 하위 줄에 물려준다(v1과 같다).
//   4) 상품 링크만 있는 줄과 각주 줄(판매 페이지 제목)은 기준을 찾는 데 쓰지 않는다. AI의 말이 아니라 상품명이기 때문이다.
//   5) 표본을 다시 읽고 더한 규칙(1차 수정 뒤에도 안 묶임 71문장 중 16개가 제품 설명이었다):
//      - 표기 차이: '쌤'과 '샘'을 같게 보고, 엔티티 이름 괄호 안 영문(예: Samsonite)도 별칭으로 쓴다.
//      - Google AI Overviews 원문은 브랜드 링크 글자가 빠져 "- : 설명", ", , 등" 꼴로 온다. 이 빈자리가 있는 줄은 묶임으로 본다.
//      - 항목 제목(콜론 앞)이 제품명처럼 보이면(사양 약어가 아닌 영문 단어, 또는 조사 없는 명사 5개 이상) 엔티티 목록에 없어도 묶임으로 본다.
//      - 들여 쓴 이어지는 줄은 바로 위 목록 항목을 물려받는다.
//      - 브랜드를 말한 문단 바로 뒤의 "- 가격: …", "- 크기·무게: …" 같은 사양 불릿은 그 브랜드를 물려받는다.
import { clean as cleanV1 } from './clean.mjs';

export const PRICE_RE = /[0-9][0-9,.]*\s*(만\s*)?(천\s*)?원|\$\s?[0-9]|[0-9]\s*(달러|엔)\b|₩\s?[0-9]/;

const MD_LINK = /\[((?:[^\[\]]|\[[^\]]*\])*)\]\((https?:[^)\s]*)\)/g;
const MARKERS = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

export function clean(text) {
  return text
    .replace(MD_LINK, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(MARKERS, '')
    .replace(/\s*\[강조 표시 (시작|끝)\]\s*/g, ' ')
    .replace(/\s?_[A-Za-z0-9-]*_[A-Za-z0-9_-]{10,}/g, '') // Google AI Overviews 인용 표지
    .replace(/\s*\((?:[a-z0-9-]+\.)+[a-z]{2,}\)/gi, '') // "(site.com)" 출처 표기
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/[ \t]+([.,])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ');
}

export function aliases(name) {
  const out = new Set([norm(name)]);
  for (const m of name.matchAll(/\(([A-Za-z][^)]{2,})\)/g)) out.add(m[1].trim());
  name = norm(name);
  const noParen = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  out.add(noParen);
  const words = noParen.split(/\s+/);
  if (words.length > 1 && words[0].length >= 2) out.add(words[0]);
  if (words.length > 2) out.add(words.slice(0, 2).join(' '));
  return [...out].filter((x) => x.length >= 2);
}

const norm = (x) => x.replace(/쌤/g, '샘');

function brandsIn(line, ents) {
  const found = new Set();
  const l = norm(line);
  for (const e of ents) if (e.alias.some((al) => l.includes(al))) found.add(e.slug);
  return found;
}

// 빠진 브랜드 이름 자리: "- : 설명", "- **:**", "갖춘 , , 등"
const EMPTY_SLOT = /^\s*(?:[-*•]|\d+[.)])\s*[:：]|,\s*,|\s,\s+등/;
// 사양을 뜻하는 영문 약어(제품명 판정에서 뺀다)
const SPEC_WORDS = /^(PC|ABS|PP|TPU|TSA|LED|USB|MDF|STS|PVC|PET|EVA|BPA|ASTM|KC|DIY|TOP|AS|EXP|NEW|SET|kg|cm|mm|L)$/i;
// 조언·질문 항목에 흔한 말(제품명으로 보지 않는다)
const ADVICE_WORDS = /유무|여부|(^|\s)및(\s|$)|확인|지키|고르|선택|방법|팁|주의|체크|기준|민감|예산|원하|선호|나이|체중|성향|이나(\s|$)|추천(\s|$)|그 외/;
const PARTICLE_END = /(은|는|을|를|의|에|로|와|과|한|할|된|요|다)$/;

function looksLikeProduct(title) {
  if (!title) return false;
  const head = title.split(/[:：]| — | – | - /)[0].replace(/\([^)]*\)/g, ' ').trim();
  if (!head || head.length > 70) return false;
  const latin = head.match(/[A-Za-z][A-Za-z0-9'&.-]{2,}/g) || [];
  if (latin.some((w) => !SPEC_WORDS.test(w))) return true;
  if (ADVICE_WORDS.test(head)) return false;
  const tokens = head.split(/\s+/).filter(Boolean);
  return tokens.length >= 5 && tokens.filter((t) => PARTICLE_END.test(t)).length <= 1;
}

const SPEC_LABEL = /^\s*[-*•]\s*(공식몰 ?)?(가격|판매가|크기|무게|수납|용량|소재|바퀴|휠|보증|사이즈|치수|구성|색상|특징|장점|단점)[·/ ]?[가-힣]{0,4}\s*[:：]/;

const SUB_LABEL = /^\s*[-*•]?\s*(장점|단점|특징|추천 ?이유|추천 ?대상|추천|가격|고려 ?사항|대상|대표 ?제품|대표|주의|참고|모델|라인|소재)\s*[:：]/;
const HEADING = /^\s*#{1,6}\s/;
const BOLD_LINE = /^\s*(?:[^\p{L}\p{N}\s*#|]{1,3}\s*)?\*\*[^*]+\*\*\s*[:：]?\s*$/u;
const TOP_ITEM = /^\s?(?:\d+[.)]|[-*•])\s/;
const SUB_ITEM = /^\s{2,}(?:\d+[.)]|[-*•])\s/;
// 상품 링크만 있는 줄(불릿 포함)과 "[1] [제목](url)" 각주 줄
const LISTING = /^\s*(?:[-*•]\s*|\[\d+\]\s*)?\[(?:[^\[\]]|\[[^\]]*\])*\]\(https?:[^)]*\)\s*$/;

function splitSentences(line) {
  return line.includes('|') ? [line] : line.split(/(?<=[.!?。]|[다요]\.)\s+/);
}

function sourcesOf(rawSentence, citations) {
  const urls = [];
  for (const m of rawSentence.matchAll(MD_LINK)) urls.push(m[2]);
  for (const m of rawSentence.matchAll(MARKERS)) {
    for (const n of m[1].split(',').map((x) => Number(x.trim()))) {
      const c = citations[n - 1];
      if (c?.url) urls.push(c.url);
    }
  }
  return urls;
}

// 묶임 판정 v1(업종 비교 때 쓴 것). 전후 비교용으로만 남긴다.
function aliasesV1(name) {
  const out = new Set([name]);
  const noParen = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  out.add(noParen);
  const words = noParen.split(/\s+/);
  if (words.length > 1 && words[0].length >= 2) out.add(words[0]);
  if (words.length > 2) out.add(words.slice(0, 2).join(' '));
  return [...out].filter((x) => x.length >= 2);
}
function brandsInV1(line, ents) {
  const found = new Set();
  for (const e of ents) if (aliasesV1(e.name).some((al) => line.includes(al))) found.add(e.slug);
  return found;
}
function unitsV1(a, ents) {
  const lines = cleanV1(a.text).split('\n');
  const units = [];
  let context = new Set();
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const own = brandsInV1(line, ents);
    const isHeading = /^\s*#/.test(line) || /^\s*\d+[.)]\s/.test(line) || /^[-*•]\s/.test(line);
    const isSub = /^\s{2,}[-*•]/.test(line) || SUB_LABEL.test(line);
    let item;
    if (isSub && !/^\s*#/.test(line)) item = new Set([...own, ...context]);
    else {
      item = own;
      if (isHeading) context = own;
      else context = own.size ? own : context;
    }
    for (const s of splitSentences(line)) if (s.trim().length > 1) units.push({ text: s.trim(), raw: s, brands: item, product: false, listing: false, sources: [] });
  }
  return units;
}

function unitsV2(a, ents) {
  const lines = a.text.split('\n');
  const units = [];
  const none = { brands: new Set(), product: false, title: null };
  let section = none;
  let item = none;
  let lead = none; // 바로 앞 문단이 말한 브랜드(사양 불릿용)
  const nextNonEmpty = (i) => {
    for (let j = i + 1; j < lines.length; j++) if (lines[j].trim()) return lines[j];
    return '';
  };
  const merge = (...blocks) => ({
    brands: new Set(blocks.flatMap((b) => [...b.brands])),
    product: blocks.some((b) => b.product),
    title: blocks.map((b) => b.title).filter(Boolean).pop() || null,
  });
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].replace(/\s+$/, '');
    if (!rawLine.trim()) continue;
    const text = clean(rawLine);
    const own = brandsIn(text, ents);
    const listing = LISTING.test(rawLine);
    const emptySlot = EMPTY_SLOT.test(text);
    const itemTitle = text.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim();
    const ownBlock = { brands: own, product: emptySlot, title: null };
    let tie;
    let nextLead = none;
    if (HEADING.test(rawLine) || BOLD_LINE.test(rawLine)) {
      const title = text.replace(/^\s*#+\s*/, '').trim();
      section = { brands: own, product: own.size === 0 && (LISTING.test(nextNonEmpty(i)) || emptySlot), title };
      item = none;
      tie = section;
    } else if (rawLine.includes('|')) {
      tie = ownBlock;
    } else if (SUB_ITEM.test(rawLine) || SUB_LABEL.test(rawLine)) {
      const sub = { brands: own, product: emptySlot || (SUB_ITEM.test(rawLine) && !SUB_LABEL.test(rawLine) && looksLikeProduct(itemTitle)), title: null };
      tie = merge(section, item, sub);
    } else if (TOP_ITEM.test(rawLine)) {
      const inherit = own.size === 0 && lead.brands.size > 0 && SPEC_LABEL.test(text);
      item = { brands: inherit ? lead.brands : own, product: listing || emptySlot || looksLikeProduct(itemTitle), title: itemTitle };
      if (inherit) nextLead = lead;
      tie = merge(section, item);
    } else if (/^\s+\S/.test(rawLine) && item !== none) {
      // 들여 쓴 이어지는 줄은 바로 위 목록 항목의 설명이다
      tie = merge(section, item, ownBlock);
    } else {
      item = none;
      tie = merge(section, ownBlock);
      if (own.size) nextLead = { brands: own, product: false, title: null };
    }
    lead = nextLead;
    for (const s of splitSentences(rawLine)) {
      const t = clean(s).trim();
      if (t.replace(/^[-*•#\d.)\s]+/, '').length <= 1) continue;
      units.push({ text: t, raw: s, brands: tie.brands, product: tie.product, title: tie.title, listing, sources: sourcesOf(s, a.citations || []) });
    }
  }
  return units;
}

// mode: 'v2'(기본) | 'v1'
export function analyzeAnswer(a, dict, mode = 'v2') {
  const ents = a.entities.map((e) => ({ slug: e.slug, name: e.name, alias: aliases(e.name) }));
  const units = mode === 'v1' ? unitsV1(a, ents) : unitsV2(a, ents);
  const hits = {};
  for (const [id, c] of Object.entries(dict)) {
    for (const u of units) {
      if (u.listing || !c.re.test(u.text)) continue;
      const h = (hits[id] ??= { brands: new Set(), tied: false, units: [] });
      for (const b of u.brands) h.brands.add(b);
      if (u.brands.size || u.product) h.tied = true;
      h.units.push(u);
    }
  }
  return {
    hits,
    units,
    prices: units.filter((u) => !u.listing && PRICE_RE.test(u.text)),
  };
}
