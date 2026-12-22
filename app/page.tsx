import { p } from '@/lib/paths';
import { loadCategory, loadIndex } from '@/lib/data';
import { FixtureBanner, MissingData, WeekNotice, Disclaimer } from '@/components/Notices';
import { EvidenceList } from '@/components/Evidence';
import type { CategoryData, Finding } from '@/lib/types';

export const metadata = { alternates: { canonical: '/' } };

export default function Home() {
  const idx = loadIndex();
  const cats = idx.data?.categories ?? [];

  // 첫 화면에 보여 줄 발견: 빈 기준 후보가 가장 많은 업종의 첫 발견
  let top: { cat: CategoryData; finding: Finding } | null = null;
  const ranked = [...cats].sort((a, b) => b.gap_count - a.gap_count);
  for (const c of ranked) {
    const d = loadCategory(c.key).data;
    if (d && d.findings.length > 0) {
      top = { cat: d, finding: d.findings[0] };
      break;
    }
  }

  return (
    <>
      <FixtureBanner source={idx.source} />
      <h1>상세페이지를 쓰기 전, AI가 이 상품을 추천할 때 대는 이유를 봅니다</h1>
      <p className="lead">
        내일 상품을 올린다면 오늘 밤 첫 문단을 정해야 합니다. 사람들이 ChatGPT·Gemini·네이버 AI에 &ldquo;뭐 사야 해?&rdquo;라고 물을 때,
        AI 6곳이 이 업종 상품을 추천하며 어떤 기준을 대는지 GenRank.com 측정 답변에서 모았습니다. 우리 상품이 실제로 충족하는 기준만
        체크하면 상세페이지 첫 문단 초안이 나옵니다.
      </p>

      {idx.source === 'missing' ? <MissingData what="업종 목록" /> : <WeekNotice week={idx.data?.week_start ?? null} />}

      <h2>업종 고르기</h2>
      {idx.data ? (
        <p className="meta">
          측정 주 {idx.data.week_start ?? '알 수 없음'} · GenRank 방법론 {idx.data.methodology_version ?? '-'}
        </p>
      ) : null}
      {cats.length === 0 && idx.source !== 'missing' ? <p className="muted">이번 주에 보여 줄 업종이 없습니다.</p> : null}
      <ul className="choose">
        {cats.map((c) => (
          <li key={c.key}>
            <a href={p(`/c/${c.key}/`)}>
              <span className="choose-name">{c.name}</span>
              <span className="choose-meta">
                질문 {c.questions}개에 대한 AI 답변 {c.answers}개 · 구매 기준 {c.criteria_count}개 · 빈 기준 후보 {c.gap_count}개
              </span>
            </a>
          </li>
        ))}
      </ul>

      {top ? (
        <>
          <h2>이번 주 눈에 띄는 발견</h2>
          <div className="finding">
            <h3>{top.finding.title}</h3>
            <p>{top.finding.body}</p>
            <EvidenceList list={top.finding.evidence} cat={top.cat} empty="" />
            <p className="meta">
              {top.cat.name} · 측정 주 {top.cat.week_start ?? '알 수 없음'} ·{' '}
              <a href={top.cat.genrank_url} target="_blank" rel="noopener">
                GenRank 카테고리 페이지
              </a>
            </p>
            <a className="more" href={p(`/c/${top.cat.key}/`)}>
              {top.cat.name} 기준 전체 보기
            </a>
          </div>
        </>
      ) : null}

      <h2>쓰는 순서</h2>
      <ol className="steps">
        <li>업종을 고르면 AI 답변에 자주 나온 구매 기준이 많이 나온 순서로 보입니다. 기준마다 AI가 실제로 쓴 문장과 GenRank 원문 링크가 붙어 있습니다.</li>
        <li>
          <b>빈 기준 후보</b>는 AI가 자주 말하지만 그 기준과 함께 이름이 나온 브랜드가 적은 기준입니다. 우리 상품이 그 기준을 실제로 갖췄다면 첫 문단에서 먼저 말할 만합니다.
        </li>
        <li>상품명을 넣고 우리 상품이 실제로 충족하는 기준만 체크하면 첫 문단이 만들어집니다. {'{ }'} 자리에 실제 사양을 채워 복사하세요.</li>
        <li>측정은 매주 갱신됩니다. 지난주보다 늘거나 줄어든 기준을 업종 페이지에서 확인할 수 있습니다.</li>
      </ol>
      <Disclaimer gap />
    </>
  );
}
