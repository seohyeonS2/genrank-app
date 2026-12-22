// 근거 문장 고르기 규칙(계약 v2). build.mjs가 고르고 check-data.mjs가 같은 규칙으로 검사한다.
//
// 1) 찌꺼기 금지: 상품 ID 같은 긴 영문·숫자 토막, 마크다운 기호, 주소, 표 구분자가 남은 문장은 쓰지 않는다.
// 2) 기준을 정확히 말하는 문장만: 기준마다 근거용 표현(EVIDENCE_RE)이 문장 안에 있어야 한다.
//    세는 데 쓰는 표현(criteria.mjs의 re)보다 좁다. 세는 표현은 바꾸지 않았으므로 숫자는 그대로다.
// 3) 한 업종 안에서 같은 문장을 두 기준에 쓰지 않는다(많이 나온 기준부터 먼저 고른다).
// 4) 사람이 읽고 뺀 문장(BLOCKED): 표현은 맞지만 기준과 다른 이야기인 문장.

/** 근거 문장으로 쓸 수 없는 찌꺼기가 있으면 그 이유를, 없으면 null */
export function garbageReason(s) {
  if (/_[A-Za-z0-9]{6,}|[A-Za-z0-9_-]{24,}/.test(s)) return 'ID 같은 문자열';
  if (/\*\*|__|`|\]\(|\[[^\]]*\]|^#/.test(s)) return '마크다운 기호';
  if (/https?:\/\/|www\./.test(s)) return '주소';
  if (/\p{Extended_Pictographic}/u.test(s)) return '이모지';
  if (/\|/.test(s)) return '표 구분자';
  if (/[가-힣a-z][.!?][가-힣A-Z]/.test(s)) return '두 문장이 띄어쓰기 없이 붙음';
  if (/^[\s:：,.·…-]/.test(s.replace(/^…/, '')) ) return '앞이 끊긴 문장';
  if (/\s[:：]\s|,\s*,|\(\s*\)/.test(s)) return '빠진 글자(링크 글자가 지워진 자리)';
  return null;
}

export const normSentence = (s) => s.replace(/[…\s"'“”‘’.,·:：]/g, '');

// 근거용 표현. 없는 기준은 criteria.mjs의 re를 그대로 쓴다.
// 세는 표현에서 다른 기준과 겹치거나 다른 뜻으로도 쓰이는 말을 뺐다(예: 잠금장치의 '보안'은 '보안 검색대'에도 걸린다).
const COMMON_EV = {
  value: /가성비|가격 대비|저렴|(?<!최)저가|실속|합리적인 (가격|비용)|가격 부담|부담 ?없/,
  reviews: /후기|평점|별점|재구매|입소문|구매평|리뷰/,
  durability: /내구성|튼튼|견고|오래 ?(가|쓰|쓸|버티)|쉽게 (망가|찢|부서|깨지|휘)|고내구|마모|변형/,
  design: /디자인|인테리어|색상|컬러|분위기|예쁜|세련|고급스/,
  weight: /가볍|가벼|경량|자체 무게|캐리어 무게/,
  service: /A\/?S|보증|수리|사후 ?관리/,
  care: /세척|세탁|씻|물빨래|건조|위생/,
};
export const EVIDENCE_RE = {
  'products-pets-toys': {
    ...COMMON_EV,
    swallow: /삼키|삼킬|삼킴|조각|부품|뜯어|찢어|솜/,
    'safe-material': /무독성|천연 ?고무|BPA|안전한 소재|인증|ASTM|유해 (물질|성분)|식품 ?등급/,
    size: /크기|사이즈|견종|체급|몸무게|소형견|중형견|대형견|입 크기/,
    engagement: /흥미|본능|사냥 ?(놀이|욕구|본능)|호기심/,
    treat: /간식|노즈워크|냄새 ?맡/,
    dental: /치아|치석|이갈이|잇몸|이빨|이가 (깨|상|부러)/,
    alone: /혼자|분리불안|외출|집을 비|보호자가 없/,
    sound: /소리|삑삑|소음/,
    auto: /충전|배터리|자동 (모드|작동|장난감)|타이머|센서/,
  },
  'products-home-storage': {
    ...COMMON_EV,
    space: /공간 ?(활용|효율|절약)|틈새|자투리|슬림|좁은|데드 ?스페이스/,
    load: /하중|무거운 (물건|짐)|휘어|휘지|처짐|처지|버티|\d ?kg/,
    moisture: /습기|습한|녹(이|슬| 방지)|방청|물 ?빠짐|결로|곰팡이|물기에 강/,
    install: /무타공|타공|설치 ?(방식|가 (쉽|간편|편))|조립|흡착|접착|무볼트|(벽|천장)에? ?(직접 )?고정/,
    visible: /투명|내용물이 (보|확인)|라벨/,
    mobility: /바퀴|이동식|캐스터/,
    stack: /쌓|적층|모듈/,
    access: /꺼내|개폐|도어|슬라이딩|인출|여닫/,
    adjust: /높이 ?조절|칸 ?조절|조절 가능|칸막이/,
    'size-fit': /치수|(?<![가-힣])폭(?![넓발])|깊이|실측|크기에 맞|사이즈를? (재|확인)/,
  },
  'products-fashion-luggage': {
    ...COMMON_EV,
    wheels: /바퀴|휠|굴러|주행/,
    noise: /소음|조용|저소음/,
    material: /폴리카보네이트|PC|알루미늄|폴리프로필렌|PP|ABS|소재/,
    frame: /프레임형|프레임 타입|지퍼형|잠금쇠|클립식|지퍼 (방식|타입)/,
    lock: /TSA|잠금|자물쇠|도난/,
    expand: /확장|과수납/,
    airline: /기내 ?반입|수하물|항공사|23 ?kg|규정/,
    organize: /내부 (구성|공간|수납)|포켓|칸막이|파티션|오픈형|전면 ?오픈|수납 (공간|력|칸)/,
    impact: /충격|스크래치|흠집|찍힘|긁힘|복원/,
    handle: /핸들(?!링)|트롤리|손잡이(가|를|는| 높이| 단)/,
  },
};

/** 근거로 맞지 않으면 이유, 맞으면 null. dict는 그 업종의 기준 사전(다른 기준과 겹치는지 보려고 쓴다). */
export function fitReason(catKey, id, s, dict) {
  const re = evidenceRe(catKey, id, dict[id].re);
  if (!re.test(s)) return '기준 표현 없음';
  const body = s.replace(/…$/, '');
  if (!/[.!]$|(다|요|죠)$/.test(body) && !s.endsWith('…')) return '문장이 아님(제목·목록)';
  if (id === 'reviews' && /기반이|기사|자료|정리(했|해 드)|추천해 드/.test(s)) return '정보 출처를 밝히는 문장';
  if (/추천해 드립니다|정리해 드릴|소개해 드|참고해 보세요[.!]?$/.test(s)) return '목록 머리말';
  if (/(모델|제품|브랜드)(들)?(입니다|이에요|예요)[.!]?…?$|소개됩니다[.!]?$|추천됩니다[.!]?$/.test(s)) return '제품 소개 문장';
  if (focusCount(catKey, id, s, dict) >= 3) return '여러 기준을 늘어놓은 문장';
  return null;
}

/** 이 문장이 다른 기준의 근거용 표현과 몇 개나 겹치는지 */
export function focusCount(catKey, id, s, dict) {
  return Object.keys(dict).filter((k) => k !== id && evidenceRe(catKey, k, dict[k].re).test(s)).length;
}

// 사람이 원문을 읽고 뺀 문장(앞부분 일치). 표현은 맞지만 기준과 다른 이야기이거나, 목록 머리말·안내문인 문장.
export const BLOCKED = {
  'products-pets-toys': {
    'durability': [
      { starts: '강아지 성향과 목적에 따라 가장 추천하는 튼튼한 장난감 종류는', reason: '목록 머리말' },
    ],
    'sound': [
      { starts: '강아지가 물어뜯는 힘(이빨의 세기)이나 성향에 따라 튼튼한 삑삑이', reason: '소리가 아니라 내구성 이야기' },
      { starts: '강아지가 인형을 뜯어 솜이나 삑삑이 장치', reason: '소리가 아니라 삼킴 이야기' },
      { starts: '솔리드 고무 제품이 오래갑니다', reason: '소리가 아니라 내구성 이야기' },
    ],
    'treat': [
      { starts: '강아지의 성향(활동적인 타입 vs', reason: '간식·노즈워크를 직접 말하지 않음' },
    ],
    'value': [
      { starts: '밧줄장난감 8종 세트: 이빨 청소와', reason: '상품명을 옮긴 문장' },
      { starts: '국내 쇼핑몰 기준으로 가성비가 좋다고 소개된 제품은', reason: '목록 머리말' },
      { starts: '소재 확인: 저가 중국산', reason: '가격이 아니라 소재 냄새 이야기' },
      { starts: '크기와 안전성: 강아지 입에 통째로', reason: '가격이 아니라 크기 이야기(부담 없이)' },
    ],
    'dental': [
      { starts: '반려동물 장난감은 반려동물의 종류', reason: '목적을 늘어놓은 문장' },
    ],
    'reviews': [
      { starts: '자동·전동 놀이기기 비교: 펫프렌즈', reason: '다른 페이지로 안내하는 문장' },
      { starts: '더 자세한 추천 목록이나 후기는', reason: '다른 글로 안내하는 문장' },
      { starts: '2026년 기준으로 여러 리뷰에서 자주 언급되는 브랜드는', reason: '목록 머리말' },
    ],
  },
  'products-home-storage': {
    'value': [
      { starts: '옷장 정리용품은 가성비형, 투명 서랍형', reason: '유형을 늘어놓은 문장' },
      { starts: '최저가 13,890원에 판매되는', reason: '가성비가 아니라 가격 하나' },
    ],
    'adjust': [
      { starts: '용도(리빙박스, 행거 수납, 서랍장 칸막이 등)', reason: '유형을 늘어놓은 문장' },
      { starts: '원래 서류 보관용이지만', reason: '칸 조절이 아니라 다른 용도 이야기' },
    ],
    'design': [
      { starts: '용도(리빙박스, 행거 수납, 서랍장 칸막이 등)', reason: '유형을 늘어놓은 문장' },
      { starts: '디자인과 적층도 중요: 리빙숲', reason: '제품 소개 문장(적재하중)' },
    ],
    'access': [
      { starts: '냉장고 옆 좁은 틈새를 완벽 활용하는 슬라이딩', reason: '제품 소개와 가격' },
      { starts: '키 큰 슬라이딩 틈새수납장이', reason: '꺼내기가 아니라 목록 소개' },
    ],
  },
  'products-fashion-luggage': {
    'wheels': [
      { starts: '현재 캐리어를 바꾸고 싶다면: 바퀴만 교체', reason: '바퀴를 고르는 기준이 아님' },
      { starts: '대한항공 일반석은 손잡이·바퀴 포함', reason: '기내 반입 규정 이야기' },
    ],
    'durability': [
      { starts: '여행 스타일과 예산에 맞춰 선택할 수 있도록', reason: '목록 머리말' },
      { starts: '생각하시는 가격대나 선호하는 크기가 있다면', reason: '되묻는 문장' },
    ],
    'weight': [
      { starts: '가능하면 히노모토 바퀴나 우수한 더블 휠', reason: '무게가 아니라 바퀴 이야기(체감 무게)' },
      { starts: '한 자료는 1~2박 가벼운 일정에는', reason: '무게가 아니라 가벼운 일정' },
    ],
    'impact': [
      { starts: '요약: 가성비와 실용성은 EVOA Z', reason: '제품 요약 문장' },
    ],
    'airline': [
      { starts: '안전하게 보호할 수 있고, 시각적으로 깔끔하며', reason: '목록 머리말(프레임형 소개)' },
      { starts: '일반 여행용 캐리어와 달리 출장용 캐리어는', reason: '여러 기준을 늘어놓은 문장' },
      { starts: '공항에서 수하물로 부칠 때 막 던져져도', reason: '규정이 아니라 제품 소개' },
    ],
    'design': [
      { starts: '일반 여행용 캐리어와 달리 출장용 캐리어는', reason: '여러 기준을 늘어놓은 문장' },
      { starts: '한 줄 결론: 가벼움과 실용성을 우선하면', reason: '제품 요약 문장' },
      { starts: '여행용 캐리어 브랜드는 가격대, 내구성, 디자인', reason: '여러 기준을 늘어놓은 문장' },
    ],
    'handle': [
      { starts: '캐리어 선택 시에는 인치 표기보다는 바퀴와 손잡이를', reason: '기내 반입 치수 이야기' },
      { starts: '바퀴 기술: 특수 우레탄 소재를', reason: '핸들이 아니라 바퀴 이야기(핸들링)' },
      { starts: '항공사 기내 반입은 ‘20인치’ 표기만', reason: '기내 반입 규정 이야기' },
    ],
    'reviews': [
      { starts: '여러 해외 리뷰 매체가 같은 제품을', reason: '정보 출처를 밝히는 문장' },
      { starts: '해외 리뷰 위주이고', reason: '정보 출처를 밝히는 문장' },
      { starts: '다만 이 글은 쿠팡 로켓배송 구매 링크가', reason: '정보 출처를 밝히는 문장' },
    ],
  },
};

export function evidenceRe(catKey, id, fallback) {
  return EVIDENCE_RE[catKey]?.[id] ?? fallback;
}

export function blockedReason(catKey, id, s) {
  const list = BLOCKED[catKey]?.[id] ?? [];
  const hit = list.find((b) => normSentence(s).includes(normSentence(b.starts)));
  return hit ? hit.reason : null;
}
