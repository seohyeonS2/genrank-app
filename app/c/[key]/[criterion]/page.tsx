import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Models, Share } from '@/components/Cells';
import { About, DataNotice } from '@/components/Notices';
import { Parts } from '@/components/Parts';
import { Quote } from '@/components/Quote';
import { criterionParams, loadCategory } from '@/lib/data';
import { sentenceParts } from '@/lib/draft';
import { modelName, pct, weekText } from '@/lib/format';
import { p } from '@/lib/paths';
import { quoteView, rowView } from '@/lib/view';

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

  const row = rowView(c, cat);
  const others = cat.criteria.filter((x) => x.id !== c.id).slice(0, 6);

  return (
    <>
      <nav className="crumbs" aria-label="위치">
        <a href={p('/')}>홈</a> <span aria-hidden="true">/</span> <a href={p(`/c/${cat.key}/`)}>{cat.name}</a>
      </nav>
      <DataNotice source={source} week={cat.week_start} />
      <h1>
        <small>{cat.name} 구매 기준</small> {c.name}
      </h1>
      <p className="lead">{c.summary}</p>

      <div className="bench">
        <div className="bench-main crit">
          <Share total={cat.answers_total} said={c.answers} tied={c.tied_answers} gap={c.gap} />
          <p>{weekText(c, cat)}</p>

          <h2>AI가 실제로 쓴 문장</h2>
          {row.quotes.length === 0 ? <p>이번 주에 실을 근거 문장이 없습니다.</p> : row.quotes.map((q, i) => <Quote key={i} q={q} big />)}

          <h2>AI별로 말한 답변</h2>
          <Models list={row.models} />

          <h2>함께 이름이 나온 브랜드</h2>
          {c.brands.length === 0 ? (
            <p>이번 주에는 없습니다. AI가 이 기준을 고르는 법으로만 말했습니다.</p>
          ) : (
            <ul className="links">
              {c.brands.map((b) => (
                <li key={b.slug}>
                  <a href={b.genrank_url} target="_blank" rel="noopener">
                    {b.name}
                  </a>
                  <span>답변 {b.answers}개</span>
                </li>
              ))}
            </ul>
          )}

          {c.price_examples.length > 0 ? (
            <>
              <h2>AI 답변 속 가격 예시</h2>
              <ul className="prices">
                {c.price_examples.map((x, i) => (
                  <li key={i}>
                    <p>{x.text}</p>
                    <a href={x.genrank_url} target="_blank" rel="noopener">
                      {modelName(cat, x.model_id)} 답변, GenRank에서 원문 보기
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>

        <aside className="bench-side crit-side" aria-label="이 기준으로 쓰는 문장">
          <div className="ms">
            <div className="ms-head">
              <h2>이 기준으로 쓰는 문장</h2>
            </div>
            <div className="paper">
              <p className="paper-text">
                <Parts parts={sentenceParts(c.draft, () => '', '')} />
              </p>
            </div>
            <div className="actions">
              <a className="btn" href={p(`/c/${cat.key}/#pick=${c.id}`)}>
                이 기준으로 문단 만들기
              </a>
            </div>
            <p className="ms-tip">우리 상품이 실제로 갖췄을 때만 쓰세요. 네모 칸은 다음 화면에서 채웁니다.</p>
          </div>
        </aside>
      </div>

      <h2>{cat.name}의 다른 기준</h2>
      <ul className="links links-cols">
        {others.map((o) => (
          <li key={o.id}>
            <a href={p(`/c/${cat.key}/${o.id}/`)}>{o.name}</a>
            <span>답변 {o.answers}개</span>
          </li>
        ))}
      </ul>
      <About cat={cat} note={c.gap ? cat.thresholds?.note : null} />
    </>
  );
}
