import { DataNotice, MissingData } from '@/components/Notices';
import { Parts } from '@/components/Parts';
import { Quote } from '@/components/Quote';
import { loadCategory, loadIndex } from '@/lib/data';
import { homeExample } from '@/lib/example';
import { p } from '@/lib/paths';
import { quoteView } from '@/lib/view';

export const metadata = { alternates: { canonical: '/' } };

/** 업종마다 다른 한 줄: 그 업종의 빈 기준, 없으면 가장 많이 나온 기준 */
function lineFor(key: string) {
  const d = loadCategory(key).data;
  const gap = d?.criteria.find((c) => c.gap);
  if (gap)
    return (
      <>
        <b>{gap.name}</b>: AI 답변 {gap.answers}개 중 {gap.tied_answers}개만 브랜드와 함께
      </>
    );
  const top = d?.criteria[0];
  if (d && top)
    return (
      <>
        <b>{top.name}</b>: AI 답변 {d.answers_total}개 중 {top.answers}개가 말한 이유
      </>
    );
  return <>이번 주 데이터를 아직 읽지 못했습니다</>;
}

export default function Home() {
  const idx = loadIndex();
  const cats = idx.data?.categories ?? [];
  const ex = homeExample();

  return (
    <>
      {idx.source === 'missing' ? <MissingData what="업종" /> : <DataNotice source={idx.source} week={idx.data?.week_start ?? null} />}
      <h1 className="home-title">
        AI가 상품을 추천하며 대는 이유로,{' '}
        <span>내&nbsp;상품 상세페이지 첫&nbsp;문단을 만드세요</span>
      </h1>

      <div className="home">
        {ex ? (
          <section className="home-example" aria-labelledby="ex-title">
            <div className="ms-head">
              <h2 id="ex-title">이런 문단이 나옵니다</h2>
              <span>상품명과 사양은 예시</span>
            </div>
            <div className="paper">
              <p className="paper-text">
                {ex.sentences.map((s, i) => (
                  <span key={i}>
                    {i > 0 ? ' ' : null}
                    <Parts parts={s} />
                  </span>
                ))}
              </p>
            </div>
            <div className="home-why">
              <h3>첫 문장을 ‘{ex.lead.name}’으로 시작한 근거</h3>
              <Quote q={quoteView(ex.lead.evidence[0], ex.cat)} big />
              <p>
                {ex.cat.name}을 추천한 AI 답변 {ex.cat.answers_total}개 중 <b>{ex.lead.answers}개</b>가 이 이유를 말했습니다. 그 {ex.lead.answers}개
                중 <b>{ex.lead.tied_answers}개</b>만 브랜드·제품과 함께였습니다.
              </p>
            </div>
          </section>
        ) : null}

        <section className="home-pick" aria-labelledby="pick-title">
          <h2 id="pick-title">내 업종 고르기</h2>
          <p>AI는 자주 말하는데 브랜드 이름은 잘 붙지 않는 이유가 있습니다. 우리 상품이 갖췄다면 첫 문장에 쓸 만합니다.</p>
          {cats.length === 0 && idx.source !== 'missing' ? <p>이번 주에 보여 줄 업종이 없습니다.</p> : null}
          <ul className="pick">
            {cats.map((c) => (
              <li key={c.key}>
                <a href={p(`/c/${c.key}/`)}>
                  <span className="pick-name">{c.name}</span>
                  <span className="pick-line">{lineFor(c.key)}</span>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M4 10h12M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
          <p className="muted">
            지금은 이 업종만 다룹니다. 다른 업종의 AI 답변은{' '}
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">
              GenRank.com
            </a>
            에서 볼 수 있습니다.
          </p>
        </section>
      </div>

      {idx.data ? (
        <section className="about" aria-label="데이터 안내">
          <p>
            측정 주 {idx.data.week_start ?? '알 수 없음'}, GenRank 방법론 {idx.data.methodology_version ?? '알 수 없음'}. 매주 새 측정으로 바뀝니다.
          </p>
          <p>숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다. 브랜드가 적게 붙은 이유라고 해서 잘 팔린다는 뜻도 아닙니다.</p>
        </section>
      ) : null}
    </>
  );
}
