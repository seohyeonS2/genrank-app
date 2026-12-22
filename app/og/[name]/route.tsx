// og:image PNG. 정적 내보내기에서 out/og/{이름}.png 파일로 나온다.
//   home.png, {업종}.png, {업종}--{기준}.png
import { categoryKeys, criterionParams, loadCategory, loadIndex } from '@/lib/data';
import { ogImage } from '@/lib/og';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { name: 'home.png' },
    ...categoryKeys().map((k) => ({ name: `${k}.png` })),
    ...criterionParams().map((p) => ({ name: `${p.key}--${p.criterion}.png` })),
  ];
}

const fakeMark = (s: string) => (s === 'fixture' ? ' · 가짜 데이터' : '');

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const base = name.replace(/\.png$/, '');
  if (base === 'home') {
    const idx = loadIndex();
    return ogImage({
      kicker: 'AI가 말하는 구매 기준',
      title: 'AI가 상품을 추천하며 대는 이유로, 내 상품 상세페이지 첫 문단을 만드세요',
      lines: [idx.data?.categories.map((c) => c.name).join(' · ') ?? ''],
      foot: `출처: GenRank.com · 측정 주 ${idx.data?.week_start ?? '-'}${fakeMark(idx.source)}`,
    });
  }
  const [key, criterion] = base.split('--');
  const { source, data } = loadCategory(key);
  if (criterion) {
    const c = data?.criteria.find((x) => x.id === criterion);
    return ogImage({
      kicker: `${data?.name ?? key} 구매 기준`,
      title: c?.name ?? criterion,
      lines: c
        ? [`AI 답변 ${data!.answers_total}개 중 ${c.answers}개가 이 이유를 말했습니다`, `그 ${c.answers}개 중 ${c.tied_answers}개${c.gap ? '만' : '는'} 브랜드·제품과 함께였습니다`]
        : [],
      foot: `출처: GenRank.com · 측정 주 ${data?.week_start ?? '-'}${fakeMark(source)}`,
    });
  }
  return ogImage({
    kicker: 'AI가 말하는 구매 기준',
    title: `${data?.name ?? key}, AI가 추천하며 대는 이유로 쓰는 첫 문단`,
    lines: (data?.criteria ?? []).slice(0, 3).map((c) => `${c.name}: 답변 ${data!.answers_total}개 중 ${c.answers}개`),
    foot: `출처: GenRank.com · 측정 주 ${data?.week_start ?? '-'}${fakeMark(source)}`,
  });
}
