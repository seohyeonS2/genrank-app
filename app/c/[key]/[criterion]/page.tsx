import { p } from '@/lib/paths';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { criterionParams, loadCategory, modelName, pct } from '@/lib/data';
import { FixtureBanner, WeekNotice, Disclaimer } from '@/components/Notices';
import { EvidenceList } from '@/components/Evidence';
import { ByModelTable, CriterionFacts } from '@/components/CriterionFacts';

type Props = { params: Promise<{ key: string; criterion: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  const params = criterionParams();
  // 데이터가 없을 때도 빌드가 되도록 자리 하나를 만든다. 이 자리는 "찾는 페이지가 없습니다"를 보여 준다.
  return params.length > 0 ? params : [{ key: 'no-data', criterion: 'no-data' }];
}

function find(key: string, id: string) {
  const { source, data } = loadCategory(key);
  const c = data?.criteria.find((x) => x.id === id);
  return { source, cat: data, c };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key, criterion } = await params;
  const { cat, c } = find(key, criterion);
  if (!cat || !c) return { title: '기준을 찾을 수 없습니다' };
  const title = `${cat.name} 구매 기준 「${c.name}」: AI 답변 ${pct(c.share)}`;
  const description = `${cat.week_start} 주 GenRank 측정에서 AI 6곳이 ${cat.name} 상품을 추천하며 「${c.name}」을 말한 답변 ${c.answers}개의 근거 문장, 함께 나온 브랜드, 가격 예시.`;
  return {
    title,
    description,
    alternates: { canonical: `/c/${key}/${criterion}/` },
    openGraph: { title, description, type: 'article', url: `/c/${key}/${criterion}/`, images: [{ url: `/og/${key}--${criterion}.png`, width: 1200, height: 630 }] },
  };
}

export default async function CriterionPage({ params }: Props) {
  const { key, criterion } = await params;
  const { source, cat, c } = find(key, criterion);
  if (!cat || !c) notFound();

  return (
    <>
      <FixtureBanner source={source} />
      <nav className="crumbs">
        <a href={p("/")}>홈</a> › <a href={p(`/c/${cat.key}/`)}>{cat.name}</a> › {c.name}
      </nav>
      <h1>
        {cat.name} 구매 기준: {c.name}
        {c.gap ? <span className="tag">빈 기준 후보</span> : null}
      </h1>
      <p className="lead">{c.summary}</p>
      <p className="meta">
        측정 주 {cat.week_start ?? '알 수 없음'} · 출처:{' '}
        <a href={cat.genrank_url} target="_blank" rel="noopener">
          GenRank.com {cat.name} 카테고리
        </a>
      </p>
      <WeekNotice week={cat.week_start} />
      <CriterionFacts c={c} cat={cat} />
      {c.gap && cat.thresholds ? (
        <p className="small">
          빈 기준 후보 판정: {cat.thresholds.note} 빈 기준이 잘 팔린다는 뜻은 아닙니다.
        </p>
      ) : null}
      <Disclaimer />

      <h2>AI가 실제로 쓴 문장</h2>
      <EvidenceList list={c.evidence} cat={cat} />

      <h2>AI별 차이</h2>
      <ByModelTable c={c} cat={cat} />

      <h2>이 기준과 함께 이름이 나온 브랜드</h2>
      {c.brands.length === 0 ? (
        <p>
          이번 주에는 이 기준과 같은 문장이나 같은 항목에서 이름이 나온 브랜드가 없습니다. AI가 이 기준을 일반 조언으로만 말했다는 뜻입니다.
        </p>
      ) : (
        <>
          <p className="small muted">같은 문장이나 같은 추천 항목 안에서 이 기준과 함께 나온 브랜드입니다(최대 5곳).</p>
          <ul className="inline-list">
            {c.brands.map((b) => (
              <li key={b.slug}>
                <a href={b.genrank_url} target="_blank" rel="noopener">
                  {b.name}
                </a>{' '}
                <span className="muted small">· 답변 {b.answers}개 · GenRank 브랜드 페이지</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>AI 답변 속 가격 예시</h2>
      {c.price_examples.length === 0 ? (
        <p className="muted">이 기준을 말한 답변에서 가격이 함께 나온 예가 없습니다.</p>
      ) : (
        c.price_examples.map((p, i) => (
          <figure className="quote" key={i}>
            <blockquote>{p.text}</blockquote>
            <figcaption>
              {modelName(cat, p.model_id)} 답변 · 측정 주 {cat.week_start} ·{' '}
              <a href={p.genrank_url} target="_blank" rel="noopener">
                GenRank 질문 페이지
              </a>
            </figcaption>
          </figure>
        ))
      )}

      <h2>상세페이지에 쓸 때</h2>
      <p>우리 상품이 이 기준을 실제로 갖췄다면 이런 문장으로 시작할 수 있습니다. {'{ }'} 자리는 실제 사양으로 채우세요.</p>
      <p className="draft-out draft-text">{c.draft_sentence}</p>
      <a className="more" href={p(`/c/${cat.key}/#draft`)}>
        {cat.name} 첫 문단 초안 만들기로 가기 →
      </a>
    </>
  );
}
