// 가짜 데이터 생성기. contract.md(데이터 계약 v2)와 같은 모양의 JSON을 fixtures/ 에 만든다.
// 실제 데이터는 데이터 워커가 public/data/ 에 만든다. 이 파일들은 화면 개발용이며 화면에 "가짜 데이터"로 표시된다.
// 실행: node fixtures/make-fixtures.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const WEEK = '2026-12-21';
const PREV = '2026-12-14';
const G = 'https://www.genrank.com/ko-kr';
const models = [
  ['claude', 'Claude Haiku 5.5'], ['gemini', 'Gemini 3.5 Flash-Lite'], ['gpt', 'GPT-6 Luna'],
  ['google-aio', 'Google AI Overviews'], ['naver-ai-tab', 'Naver AI Tab'], ['naver-briefing', 'Naver AI Briefing'],
];
const PER_MODEL = 8;
const TOTAL = models.length * PER_MODEL;

const q = (slug, text) => ({ slug, text });
const brand = (slug, name, answers) => ({ slug, name, answers, genrank_url: `${G}/e/${encodeURIComponent(slug)}` });
const ev = (model_id, qq, sentence) => ({ model_id, question_slug: qq.slug, question_text: qq.text, sentence, genrank_url: `${G}/q/${qq.slug}`, source_url: null });

/** '{상품명}은 {소재}로 …' 를 v2 의 template + slots 로 바꾼다 */
function draft(sentence) {
  const slots = [];
  const template = sentence.replace(/^\{상품명\}은 /, '').replace(/\{([^{}]+)\}/g, (_m, label) => {
    slots.push({ id: `slot${slots.length + 1}`, label, placeholder: `예: (가짜) ${label}`, required: true });
    return `{slot${slots.length}}`;
  });
  return { template, slots };
}

function crit(c, qs) {
  const share = Math.round((c.answers / TOTAL) * 100) / 100;
  return {
    id: c.id, name: c.name, summary: c.summary,
    answers: c.answers, share,
    previous_answers: c.prev,
    tied_answers: Math.round(c.answers * c.tied), tied_share: c.tied, gap: share >= 0.2 && c.tied <= 0.5,
    by_model: models.map(([id], i) => ({ model_id: id, answers: c.by[i], of: PER_MODEL })),
    brands: c.brands,
    evidence: c.ev,
    price_examples: c.price ?? [],
    draft: draft(c.draft),
  };
}

function category(key, name, qs, criteria, findings) {
  const list = criteria.map((c) => crit(c, qs)).sort((a, b) => b.share - a.share);
  return {
    key, name, genrank_url: `${G}/c/${key}`,
    week_start: WEEK, previous_week: PREV, methodology_version: '7.2',
    answers_total: TOTAL,
    models: models.map(([model_id, n]) => ({ model_id, name: n, answers: PER_MODEL })),
    thresholds: { min_share: 0.2, max_tied_share: 0.5, note: '답변의 20% 이상에 나오고, 그중 브랜드와 같은 문장·항목에 묶인 답변이 절반 이하인 기준을 빈 기준 후보로 표시합니다.' },
    criteria: list, findings,
  };
}

// ── 반려동물 장난감 ─────────────────────────────
const pq = [q('fake-pet-toy-chewer', '이빨이 센 강아지용 장난감 추천'), q('fake-pet-toy-alone', '혼자 있는 시간이 긴 강아지 장난감'), q('fake-cat-toy-hunt', '실내 고양이 사냥놀이 장난감 추천')];
const pets = category('products-pets-toys', '반려동물 장난감', pq, [
  { id: 'durability', name: '내구성', summary: '물어뜯어도 오래 버티는지', answers: 34, prev: 31, tied: 0.71, by: [6, 5, 7, 5, 6, 5],
    brands: [brand('fake-kong', '가짜브랜드 콩콩', 14), brand('fake-nylabone', '가짜브랜드 나일본', 9)],
    ev: [ev('gpt', pq[0], '(가짜) 씹는 힘이 강한 아이라면 천연 고무로 만든 두꺼운 장난감이 오래 버팁니다.')],
    draft: '{상품명}은 {소재}로 만들어 씹는 힘이 센 아이도 오래 쓸 수 있습니다.' },
  { id: 'swallow', name: '삼킴·파손 안전', summary: '조각이 떨어져 삼킬 위험이 없는지', answers: 29, prev: 22, tied: 0.31, by: [6, 4, 5, 3, 6, 5],
    brands: [brand('fake-kong', '가짜브랜드 콩콩', 5)],
    ev: [ev('claude', pq[0], '(가짜) 작은 부품이나 솜이 빠져나오는 제품은 삼킬 위험이 있어 피하는 것이 좋습니다.'),
         ev('naver-ai-tab', pq[1], '(가짜) 혼자 노는 동안에는 뜯어져 조각이 나는 장난감을 주지 마세요.')],
    draft: '{상품명}은 한 덩어리로 만들어 조각이 떨어지지 않도록 했고, 아이 입 크기보다 큰 {크기} 사이즈입니다.' },
  { id: 'size', name: '크기·견종 맞춤', summary: '아이 체급과 입 크기에 맞는지', answers: 22, prev: 21, tied: 0.64, by: [4, 3, 4, 3, 4, 4],
    brands: [brand('fake-nylabone', '가짜브랜드 나일본', 7)],
    ev: [ev('gemini', pq[0], '(가짜) 반드시 견종과 몸무게에 맞는 사이즈를 고르세요.')],
    draft: '{상품명}은 {체급} 아이에게 맞춘 크기로 나옵니다.' },
  { id: 'alone', name: '혼자 놀기·분리불안', summary: '보호자 외출 중 혼자 놀 수 있는지', answers: 15, prev: 16, tied: 0.4, by: [3, 2, 3, 2, 3, 2],
    brands: [], ev: [ev('naver-briefing', pq[1], '(가짜) 간식을 넣는 장난감은 혼자 있는 시간의 스트레스를 줄여 줍니다.')],
    draft: '{상품명}은 간식을 넣어 두면 보호자가 없는 동안 혼자 놀 수 있습니다.' },
  { id: 'sound', name: '소리(삑삑이·소음)', summary: '소리가 나는지, 집 안에서 시끄럽지 않은지', answers: 11, prev: null, tied: 0.27, by: [2, 2, 2, 1, 2, 2],
    brands: [], ev: [ev('claude', pq[2], '(가짜) 아파트라면 소리가 크지 않은 장난감이 편합니다.')],
    draft: '{상품명}은 {소리 특징}이라 집 안에서 쓰기 편합니다.' },
], [
  { title: '"삼킴·파손 안전"은 답변 열에 여섯 꼴로 나오지만 이 기준과 함께 이름이 나온 브랜드는 하나뿐입니다', body: '(가짜) AI 6곳 모두 이 기준을 말했지만 대부분 일반 조언으로 쓰였습니다. 지난주보다 언급 답변이 22개에서 29개로 늘었습니다.', evidence: [ev('claude', pq[0], '(가짜) 작은 부품이나 솜이 빠져나오는 제품은 삼킬 위험이 있어 피하는 것이 좋습니다.')] },
]);

// ── 수납·정리 ─────────────────────────────
const sq = [q('fake-storage-small-room', '좁은 원룸 수납장 추천'), q('fake-storage-bathroom', '욕실 수납 선반 추천')];
const storage = category('products-home-storage', '수납·정리', sq, [
  { id: 'space', name: '공간 활용', summary: '좁은 틈과 자투리 공간을 쓰는지', answers: 30, prev: 30, tied: 0.66, by: [5, 5, 6, 4, 5, 5],
    brands: [brand('fake-ikea', '가짜브랜드 이캐아', 12)], ev: [ev('gpt', sq[0], '(가짜) 폭이 좁은 슬림형 수납장은 냉장고 옆 틈새에 들어갑니다.')],
    draft: '{상품명}은 폭 {폭}cm로 냉장고 옆이나 세탁기 옆 틈에 들어갑니다.' },
  { id: 'moisture', name: '습기·녹 방지', summary: '물기 있는 곳에서도 녹슬지 않는지', answers: 18, prev: 12, tied: 0.33, by: [3, 3, 4, 2, 3, 3],
    brands: [], ev: [ev('naver-ai-tab', sq[1], '(가짜) 욕실에서는 녹이 슬지 않는 스테인리스나 플라스틱 소재를 고르세요.')],
    draft: '{상품명}은 {소재}로 만들어 욕실처럼 물기 있는 곳에서도 녹이 슬지 않습니다.' },
  { id: 'load', name: '하중·처짐', summary: '무거운 물건을 올려도 휘지 않는지', answers: 14, prev: 15, tied: 0.43, by: [2, 3, 3, 2, 2, 2],
    brands: [], ev: [ev('claude', sq[0], '(가짜) 선반 한 칸이 버티는 하중을 꼭 확인하세요.')],
    price: [{ model_id: 'gpt', question_slug: sq[0].slug, text: '(가짜) 3단 철제 선반은 3만~6만 원대가 많습니다.', genrank_url: `${G}/q/${sq[0].slug}` }],
    draft: '{상품명}은 선반 한 칸에 {하중}kg까지 올릴 수 있습니다.' },
], [
  { title: '욕실 질문에서 "녹"을 말한 답변이 한 주 만에 12개에서 18개로 늘었습니다', body: '(가짜) 하지만 이 기준과 함께 이름이 나온 브랜드는 없었습니다.', evidence: [] },
]);

// ── 캐리어 ─────────────────────────────
const lq = [q('fake-luggage-carry-on', '기내용 캐리어 추천'), q('fake-luggage-family', '가족 여행용 대형 캐리어')];
const luggage = category('products-fashion-luggage', '캐리어', lq, [
  { id: 'wheels', name: '바퀴·주행감', summary: '바퀴가 부드럽게 굴러가는지', answers: 38, prev: 36, tied: 0.79, by: [7, 6, 7, 6, 6, 6],
    brands: [brand('fake-samsonite', '가짜브랜드 샘소', 15), brand('fake-rimowa', '가짜브랜드 리모', 8)],
    ev: [ev('gemini', lq[0], '(가짜) 360도 회전하는 더블 휠이 울퉁불퉁한 길에서도 부드럽습니다.')],
    draft: '{상품명}은 {바퀴 사양} 바퀴를 달아 공항 바닥에서 부드럽게 굴러갑니다.' },
  { id: 'organize', name: '내부 수납·오픈 방식', summary: '안쪽 칸 구성과 여는 방식', answers: 21, prev: 19, tied: 0.43, by: [4, 3, 4, 3, 4, 3],
    brands: [brand('fake-samsonite', '가짜브랜드 샘소', 4)],
    ev: [ev('naver-briefing', lq[1], '(가짜) 앞면이 열리는 캐리어는 짐을 다 펼치지 않아도 꺼낼 수 있습니다.')],
    draft: '{상품명}은 {오픈 방식}이라 짐을 다 펼치지 않고도 꺼낼 수 있습니다.' },
  { id: 'airline', name: '기내 반입·수하물 규정', summary: '항공사 기내 반입 크기에 맞는지', answers: 19, prev: 20, tied: 0.37, by: [3, 4, 3, 3, 3, 3],
    brands: [], ev: [ev('claude', lq[0], '(가짜) 항공사마다 기내 반입 크기가 달라 바퀴를 포함한 총 길이를 확인해야 합니다.')],
    price: [{ model_id: 'gpt', question_slug: lq[0].slug, text: '(가짜) 20인치 기내용은 10만~30만 원대가 많습니다.', genrank_url: `${G}/q/${lq[0].slug}` }],
    draft: '{상품명}은 바퀴 포함 {규격}로 주요 항공사의 기내 반입 크기에 맞습니다.' },
], []);

const cats = [pets, storage, luggage];
for (const c of cats) writeFileSync(join(here, `${c.key}.json`), JSON.stringify(c, null, 2) + '\n');
writeFileSync(join(here, 'index.json'), JSON.stringify({
  generated_at: '2026-12-22T00:00:00.000Z', week_start: WEEK, methodology_version: '7.2',
  categories: cats.map((c) => ({ key: c.key, name: c.name, questions: 8, answers: c.answers_total, criteria_count: c.criteria.length, gap_count: c.criteria.filter((x) => x.gap).length, genrank_url: c.genrank_url })),
}, null, 2) + '\n');
console.log('fixtures written');
