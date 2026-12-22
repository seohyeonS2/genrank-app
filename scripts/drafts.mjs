// 업종별 상세페이지 첫 문단 문장 틀(계약 v2의 criteria[].draft).
//
// 쓰는 법: 셀러가 그 기준을 실제로 충족한다고 체크하면 화면이 template의 {슬롯}을 셀러 입력으로 바꾼다.
// 화면은 첫 문장 앞에만 상품명을 붙인다("튼튼 공은 " + template). 그래서 template은 주어 없이도,
// 상품명을 앞에 붙여도 자연스러운 한국어 1~2문장으로 쓴다.
//
// 규칙(check-data.mjs가 검사한다)
// - template에 상품명 자리를 두지 않는다. {사양} 같은 일반 이름 대신 구체적인 슬롯 이름을 쓴다.
// - 슬롯은 0~3개, id는 영문 소문자·숫자·_. 슬롯 바로 뒤에 조사를 붙이지 않고 명사를 둔다("{material} 소재로").
// - 근거 없는 효능·안전·인증 단정("무독성", "안전합니다", "예방", "보장")을 쓰지 않는다. 인증은 셀러가 칸에 적은 그대로만 나온다.
const s = (id, label, placeholder, required = true) => ({ id, label, placeholder, required });

export const DRAFTS = {
  'products-pets-toys': {
    value: {
      template: '{set} 구성으로 {price}에 판매합니다.',
      slots: [s('set', '구성', '예: 로프 2개와 공 1개'), s('price', '판매가', '예: 12,900원')],
    },
    reviews: {
      template: '구매 후기 {review_count}건의 평균 평점은 {rating}입니다.',
      slots: [s('review_count', '후기 수', '예: 1,240'), s('rating', '평균 평점', '예: 4.8점')],
    },
    care: {
      template: '{wash_method} 방식으로 씻을 수 있어 침이 묻어도 바로 관리할 수 있습니다.',
      slots: [s('wash_method', '세척 방법', '예: 미온수 손세척, 세탁망 넣어 세탁기')],
    },
    durability: {
      template: '{material} 소재에 두께 {thickness} 구조로 만들어 물고 당기는 놀이를 오래 견디도록 했습니다.',
      slots: [s('material', '소재', '예: 천연 고무'), s('thickness', '두께', '예: 1.2cm')],
    },
    swallow: {
      template: '{structure} 구조라 놀이 중 작은 조각이 떨어져 나오지 않도록 만들었고, 크기는 {size}입니다. 닳거나 찢어진 곳이 보이면 바로 새것으로 바꿔 주세요.',
      slots: [s('structure', '구조', '예: 솜과 부품 없는 통고무 일체형'), s('size', '크기', '예: 지름 7cm, 중형견용')],
    },
    'safe-material': {
      template: '{material} 소재로 만들었고, {test} 결과를 상세 이미지에 함께 실었습니다.',
      slots: [s('material', '소재', '예: 천연 고무'), s('test', '시험·인증 이름', '예: KC 어린이제품 공급자적합성 확인')],
    },
    size: {
      template: '{size_option} 크기로 나와 {fit_for}에게 맞춰 고를 수 있습니다.',
      slots: [s('size_option', '크기 구성', '예: S(지름 5cm)·M(7cm)·L(9cm) 세 가지'), s('fit_for', '맞는 대상', '예: 5kg 이하 소형견부터 대형견까지')],
    },
    engagement: {
      template: '{play_action} 움직임으로 호기심을 끌어 {play_type} 놀이를 하게 합니다.',
      slots: [s('play_action', '움직임', '예: 굴리면 방향이 바뀌는 불규칙한'), s('play_type', '놀이 종류', '예: 쫓고 잡는 사냥')],
    },
    treat: {
      template: '{treat_spot} 칸에 간식을 넣어 두면 냄새를 맡으며 꺼내 먹는 노즈워크 놀이가 됩니다.',
      slots: [s('treat_spot', '간식 넣는 곳', '예: 안쪽 주름 사이 3')],
    },
    dental: {
      template: '{texture} 표면이라 이갈이 시기에 씹기 좋게 만들었습니다. 단단한 정도는 {hardness}입니다.',
      slots: [s('texture', '표면', '예: 부드러운 돌기'), s('hardness', '단단한 정도', '예: 손으로 눌러 들어가는 말랑한 고무')],
    },
    alone: {
      template: '{solo_play} 방식이라 보호자가 외출한 동안에도 혼자 가지고 놀 수 있습니다.',
      slots: [s('solo_play', '혼자 노는 방식', '예: 간식을 넣고 굴리면 조금씩 떨어지는')],
    },
    sound: {
      template: '{sound_type} 소리가 나서 관심을 끌고, 소리 크기는 {loudness} 정도입니다.',
      slots: [s('sound_type', '소리 종류', '예: 바스락거리는 비닐'), s('loudness', '소리 크기', '예: 공동주택에서 써도 부담 없는')],
    },
    auto: {
      template: '{mode} 모드로 스스로 움직이고, {charge} 방식으로 충전해 한 번에 {runtime} 놀 수 있습니다.',
      slots: [s('mode', '작동 모드', '예: 자동 굴림·간헐 작동 두 가지'), s('charge', '충전 방식', '예: USB-C'), s('runtime', '사용 시간', '예: 최대 3시간')],
    },
  },
  'products-home-storage': {
    value: {
      template: '{set} 구성을 {price}에 판매합니다.',
      slots: [s('set', '구성', '예: 3단 선반 1개와 바구니 2개'), s('price', '판매가', '예: 39,900원')],
    },
    design: {
      template: '{color} 색상과 {finish} 마감이라 {room} 어디에 두어도 잘 어울립니다.',
      slots: [s('color', '색상', '예: 화이트·우드'), s('finish', '마감', '예: 무광 분체도장'), s('room', '두는 곳', '예: 거실과 침실')],
    },
    reviews: {
      template: '구매 후기 {review_count}건의 평균 평점은 {rating}입니다.',
      slots: [s('review_count', '후기 수', '예: 860'), s('rating', '평균 평점', '예: 4.7점')],
    },
    durability: {
      template: '{material} 소재 프레임에 {finish} 마감을 더해 오래 써도 흔들림이 적게 만들었습니다.',
      slots: [s('material', '소재', '예: 두께 1.2mm 스틸'), s('finish', '마감', '예: 분체도장')],
    },
    space: {
      template: '폭 {width}의 슬림한 구조라 {spot} 같은 좁은 틈에도 들어갑니다.',
      slots: [s('width', '폭', '예: 18cm'), s('spot', '넣을 곳', '예: 냉장고 옆, 세탁기 옆')],
    },
    load: {
      template: '선반 한 칸에 {load_per_shelf}까지 올릴 수 있고, 전체 허용 하중은 {load_total}입니다.',
      slots: [s('load_per_shelf', '칸당 하중', '예: 30kg'), s('load_total', '전체 하중', '예: 120kg')],
    },
    moisture: {
      template: '{material} 소재에 {drain} 구조를 더해 욕실이나 베란다처럼 물기 있는 곳에 두기 좋게 만들었습니다.',
      slots: [s('material', '소재', '예: STS304 스테인리스'), s('drain', '물 빠짐 구조', '예: 바닥 타공')],
    },
    install: {
      template: '{install_method} 방식으로 {install_time} 만에 설치할 수 있습니다.',
      slots: [s('install_method', '설치 방식', '예: 공구 없이 끼우는 무볼트 조립'), s('install_time', '설치 시간', '예: 10분')],
    },
    visible: {
      template: '{body} 본체라 열지 않아도 안에 든 물건을 바로 확인할 수 있습니다.',
      slots: [s('body', '본체', '예: 투명 PET')],
    },
    mobility: {
      template: '{wheel} 바퀴가 달려 있어 청소할 때 쉽게 옮길 수 있습니다.',
      slots: [s('wheel', '바퀴', '예: 잠금 기능이 있는 360도 회전')],
    },
    stack: {
      template: '같은 제품을 {stack_count}까지 쌓거나 옆으로 이어 공간에 맞게 늘릴 수 있습니다.',
      slots: [s('stack_count', '쌓는 단수', '예: 4단')],
    },
    access: {
      template: '{open_method} 방식이라 위에 물건을 올려 둔 채로도 안의 물건을 꺼낼 수 있습니다.',
      slots: [s('open_method', '여닫는 방식', '예: 앞으로 당기는 서랍')],
    },
    adjust: {
      template: '선반 높이를 {adjust_step} 간격으로 바꿀 수 있어 수납할 물건 크기에 맞출 수 있습니다.',
      slots: [s('adjust_step', '조절 간격', '예: 2.5cm')],
    },
    'size-fit': {
      template: '바깥 치수는 가로 {width} × 깊이 {depth} × 높이 {height}이니 둘 자리를 재고 비교해 보세요.',
      slots: [s('width', '가로', '예: 60cm'), s('depth', '깊이', '예: 30cm'), s('height', '높이', '예: 120cm')],
    },
  },
  'products-fashion-luggage': {
    value: {
      template: '{size_label} 기준 {price}에 판매합니다.',
      slots: [s('size_label', '크기', '예: 24인치'), s('price', '판매가', '예: 159,000원')],
    },
    weight: {
      template: '{size_label} 기준 무게 {weight}의 가벼운 구조라 수하물 무게 제한 안에서 짐을 더 담을 수 있습니다.',
      slots: [s('size_label', '크기', '예: 24인치'), s('weight', '무게', '예: 3.4kg')],
    },
    design: {
      template: '{color} 색상과 {surface} 표면으로 공항에서도 내 캐리어를 쉽게 찾을 수 있습니다.',
      slots: [s('color', '색상', '예: 세이지 그린'), s('surface', '표면', '예: 세로 줄무늬 무광')],
    },
    service: {
      template: '바퀴와 손잡이 같은 부품은 {warranty} 동안 무상으로 수리해 드립니다.',
      slots: [s('warranty', '보증 기간', '예: 구매 후 2년')],
    },
    reviews: {
      template: '구매 후기 {review_count}건의 평균 평점은 {rating}입니다.',
      slots: [s('review_count', '후기 수', '예: 2,310'), s('rating', '평균 평점', '예: 4.8점')],
    },
    durability: {
      template: '{shell} 소재 쉘과 {frame} 구조로 여러 번의 여행에도 쉽게 변형되지 않도록 만들었습니다.',
      slots: [s('shell', '쉘 소재', '예: 100% 폴리카보네이트'), s('frame', '보강 구조', '예: 모서리 보강 가드')],
    },
    wheels: {
      template: '{wheel} 바퀴를 달아 공항 바닥에서 한 손으로도 부드럽게 끌 수 있습니다.',
      slots: [s('wheel', '바퀴', '예: 360도 회전 더블')],
    },
    noise: {
      template: '{wheel} 바퀴라 끌 때 나는 소리를 줄였습니다.',
      slots: [s('wheel', '바퀴', '예: 우레탄 저소음')],
    },
    material: {
      template: '겉감은 {shell} 소재로 {feature} 특성이 있습니다.',
      slots: [s('shell', '쉘 소재', '예: 100% 폴리카보네이트'), s('feature', '소재 특성', '예: 눌려도 다시 펴지는 탄성')],
    },
    frame: {
      template: '{closure} 방식으로 여닫습니다.',
      slots: [s('closure', '여닫는 방식', '예: 알루미늄 프레임과 잠금쇠 2개')],
    },
    lock: {
      template: '{lock} 잠금장치가 달려 있어 이동 중에 지퍼를 잠가 둘 수 있습니다.',
      slots: [s('lock', '잠금장치', '예: TSA 승인 다이얼')],
    },
    expand: {
      template: '확장 지퍼를 열면 폭이 {expand_width} 늘어나 돌아올 때 짐이 많아져도 담을 수 있습니다.',
      slots: [s('expand_width', '늘어나는 폭', '예: 5cm')],
    },
    airline: {
      template: '바퀴와 손잡이를 포함한 크기는 {outer_size}, 무게는 {weight}입니다. 기내 반입 기준은 항공사마다 다르니 탑승 전에 확인해 주세요.',
      slots: [s('outer_size', '외부 치수', '예: 55×40×23cm'), s('weight', '무게', '예: 2.6kg')],
    },
    organize: {
      template: '{opening} 구조에 {pockets} 수납을 갖춰 짐을 나눠 넣고 꺼내기 쉽습니다.',
      slots: [s('opening', '여는 구조', '예: 앞면이 열리는'), s('pockets', '내부 수납', '예: 지퍼 칸막이와 노트북 포켓')],
    },
    impact: {
      template: '{surface} 표면이라 부딪히거나 긁혀도 자국이 덜 남습니다.',
      slots: [s('surface', '표면', '예: 엠보 패턴 무광')],
    },
    handle: {
      template: '{handle} 트롤리 핸들이라 키에 맞춰 높이를 고를 수 있습니다.',
      slots: [s('handle', '핸들', '예: 3단 높이 조절 알루미늄')],
    },
  },
};
