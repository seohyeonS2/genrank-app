import { p } from '@/lib/paths';
import type { Metadata } from 'next';
import { categoryKeys, loadCategory, loadIndex, pct } from '@/lib/data';
import { FixtureBanner, MissingData, WeekNotice, Disclaimer } from '@/components/Notices';
import { EvidenceList } from '@/components/Evidence';
import { ByModelTable, CriterionFacts, MethodNote } from '@/components/CriterionFacts';
import { DraftBuilder } from '@/components/DraftBuilder';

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
    ? `${name} 상품을 추천할 때 AI 6곳이 댄 구매 기준(${data.week_start} 주): ${top}. 근거 문장과 GenRank 링크, 지난주 대비, 첫 문단 초안 만들기.`
    : `${name} 업종의 AI 구매 기준. 이번 주 데이터 파일이 없습니다.`;
  return {
    title: `${name}: AI가 추천할 때 대는 구매 기준`,
    description,
    alternates: { canonical: `/c/${key}/` },
    openGraph: { title: `${name}: AI가 추천할 때 대는 구매 기준`, description, type: 'article', url: `/c/${key}/`, images: [{ url: `/og/${key}.png`, width: 1200, height: 630 }] },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { key } = await params;
  const { source, data: cat } = loadCategory(key);
  const name = nameFor(key);
  const idx = loadIndex();
  const genrankUrl = cat?.genrank_url ?? idx.data?.categories.find((c) => c.key === key)?.genrank_url;

  if (!cat) {
    return (
      <>
        <nav className="crumbs">
          <a href={p("/")}>홈</a> › {name}
        </nav>
        <h1>{name}: AI가 추천할 때 대는 구매 기준</h1>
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
      </>
    );
  }

  const gaps = cat.criteria.filter((c) => c.gap);

  return (
    <>
      <FixtureBanner source={source} />
      <nav className="crumbs">
        <a href={p("/")}>홈</a> › {cat.name}
      </nav>
      <h1>{cat.name}: AI가 추천할 때 대는 구매 기준</h1>
      <p className="meta">
        측정 주 {cat.week_start ?? '알 수 없음'}
        {cat.previous_week ? ` (지난주 ${cat.previous_week}와 비교)` : ''}
        <MethodNote cat={cat} /> · AI {cat.models.length}곳 답변 {cat.answers_total}개 · 출처:{' '}
        <a href={cat.genrank_url} target="_blank" rel="noopener">
          GenRank.com {cat.name} 카테고리
        </a>
      </p>
      <WeekNotice week={cat.week_start} />
      <Disclaimer gap />
      <a className="jump-box" href="#draft">
        초안 만들기로 가기 ↓
        <small>기준 {cat.criteria.length}개 가운데 우리 상품이 충족하는 것만 체크하면 상세페이지 첫 문단이 나옵니다. 체크 목록에도 기준 설명이 함께 있습니다.</small>
      </a>

      <h2>이번 주 발견</h2>
      {cat.findings.length === 0 ? (
        <p className="muted">이번 주에는 따로 적을 만한 발견이 없습니다. 아래 기준 목록을 보세요.</p>
      ) : (
        cat.findings.map((f, i) => (
          <div className="finding" key={i}>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
            <EvidenceList list={f.evidence} cat={cat} empty="" />
          </div>
        ))
      )}

      <h2>구매 기준 {cat.criteria.length}개 (많이 나온 순)</h2>
      {cat.thresholds ? (
        <p className="small">
          <span className="tag" style={{ marginLeft: 0 }}>
            빈 기준 후보
          </span>{' '}
          판정 기준: {cat.thresholds.note} (언급 {pct(cat.thresholds.min_share)} 이상, 브랜드와 묶인 답변 {pct(cat.thresholds.max_tied_share)}{' '}
          이하) 빈 기준이 잘 팔린다는 뜻은 아닙니다.
        </p>
      ) : null}
      {cat.criteria.length > 0 ? (
        <a className="jump" href="#draft">
          목록은 건너뛰고 초안 만들기로 가기 ↓
        </a>
      ) : null}
      {cat.criteria.length === 0 ? (
        <p className="muted">이번 주 답변에서 찾은 구매 기준이 없습니다.</p>
      ) : (
        <ol className="crit-list">
          {cat.criteria.map((c) => (
            <li key={c.id} className="crit" id={`k-${c.id}`}>
              <h3>
                <a href={p(`/c/${cat.key}/${c.id}/`)}>{c.name}</a>
                {c.gap ? <span className="tag">빈 기준 후보</span> : null}
              </h3>
              <p className="muted small">{c.summary}</p>
              <CriterionFacts c={c} cat={cat} />
              <details>
                <summary className="small">
                  AI별 차이 보기
                </summary>
                <ByModelTable c={c} cat={cat} />
              </details>
              <EvidenceList list={c.evidence.slice(0, 1)} cat={cat} />
              <a className="more" href={p(`/c/${cat.key}/${c.id}/`)}>
                {c.name} 근거·브랜드·가격 예시 보기 →
              </a>
            </li>
          ))}
        </ol>
      )}

      <h2 id="draft">상세페이지 첫 문단 초안 만들기</h2>
      <p>
        {gaps.length > 0
          ? `빈 기준 후보(${gaps.map((g) => g.name).join(', ')})를 우리 상품이 실제로 갖췄다면 먼저 체크해 보세요. `
          : ''}
        갖추지 않은 기준을 체크하면 사실과 다른 상세페이지가 됩니다.
      </p>
      <DraftBuilder
        categoryKey={cat.key}
        categoryName={cat.name}
        items={cat.criteria.map((c) => ({
          id: c.id,
          name: c.name,
          summary: c.summary,
          draft_sentence: c.draft_sentence,
          gap: c.gap,
          shareText: pct(c.share),
        }))}
      />
    </>
  );
}
