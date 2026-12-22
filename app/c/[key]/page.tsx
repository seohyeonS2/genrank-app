import type { Metadata } from 'next';
import { About, DataNotice, MissingData } from '@/components/Notices';
import { Quote } from '@/components/Quote';
import { Workbench } from '@/components/Workbench';
import { categoryKeys, loadCategory, loadIndex } from '@/lib/data';
import { p } from '@/lib/paths';
import { quoteView, rowView } from '@/lib/view';

type Props = { params: Promise<{ key: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  const keys = categoryKeys();
  // 데이터 파일이 하나도 없어도 정적 내보내기가 되도록 자리 하나를 만든다("데이터 파일 없음" 화면).
  return keys.length > 0 ? keys.map((key) => ({ key })) : [{ key: 'no-data' }];
}

function nameFor(key: string): string {
  return loadCategory(key).data?.name ?? loadIndex().data?.categories.find((c) => c.key === key)?.name ?? key;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const { data } = loadCategory(key);
  const name = nameFor(key);
  const top = data?.criteria.slice(0, 3).map((c) => c.name).join(', ');
  const description = data
    ? `${name} 상품을 추천할 때 AI 6곳이 댄 구매 기준(${data.week_start} 주): ${top}. 갖춘 기준만 골라 사양을 적으면 상세페이지 첫 문단이 됩니다.`
    : `${name} 업종의 AI 구매 기준. 이번 주 데이터 파일이 없습니다.`;
  return {
    title: `${name} 상세페이지 첫 문단: AI가 추천할 때 대는 이유`,
    description,
    alternates: { canonical: `/c/${key}/` },
    openGraph: { title: `${name} 상세페이지 첫 문단: AI가 추천할 때 대는 이유`, description, type: 'article', url: `/c/${key}/`, images: [{ url: `/og/${key}.png`, width: 1200, height: 630 }] },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { key } = await params;
  const { source, data: cat } = loadCategory(key);
  const name = nameFor(key);
  const idx = loadIndex();
  const genrankUrl = cat?.genrank_url ?? idx.data?.categories.find((c) => c.key === key)?.genrank_url;

  const crumbs = (
    <nav className="crumbs" aria-label="위치">
      <a href={p('/')}>홈</a> <span aria-hidden="true">/</span> <span>{name}</span>
    </nav>
  );

  if (!cat) {
    return (
      <div className="plain">
        {crumbs}
        <h1>{name}</h1>
        <MissingData what={name} />
        {genrankUrl ? (
          <p>
            그동안은{' '}
            <a href={genrankUrl} target="_blank" rel="noopener">
              GenRank 카테고리 페이지
            </a>
            에서 AI 답변을 직접 볼 수 있습니다.
          </p>
        ) : null}
      </div>
    );
  }

  // 빈 기준 이야기는 목록 맨 위에 이미 크게 있으므로 발견에서는 뺀다
  const gapNames = cat.criteria.filter((c) => c.gap).map((c) => c.name);
  const findings = cat.findings.filter((f) => !gapNames.some((n) => f.title.includes(n)));

  return (
    <>
      {crumbs}
      <DataNotice source={source} week={cat.week_start} />
      <h1>{cat.name}, AI가 추천하며 대는 이유</h1>
      <p className="lead">우리 상품이 갖춘 것만 체크하고 사양을 적으면 상세페이지 첫 문단이 됩니다.</p>
      {cat.criteria.length === 0 ? (
        <p>이번 주 답변에서 찾은 구매 기준이 없습니다.</p>
      ) : (
        <Workbench categoryKey={cat.key} categoryName={cat.name} total={cat.answers_total} rows={cat.criteria.map((c) => rowView(c, cat))}>
          {findings.length > 0 ? (
            <section className="findings">
              <h2>이번 주에 눈에 띈 점</h2>
              {findings.map((f, i) => (
                <details key={i}>
                  <summary>{f.title}</summary>
                  <p>{f.body}</p>
                  {f.evidence.slice(0, 1).map((e, j) => (
                    <Quote key={j} q={quoteView(e, cat)} />
                  ))}
                </details>
              ))}
            </section>
          ) : null}
          <About cat={cat} note={cat.thresholds?.note} />
        </Workbench>
      )}
    </>
  );
}
