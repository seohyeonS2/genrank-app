import type { CategoryData, Evidence as Ev } from '@/lib/types';
import { modelName } from '@/lib/data';

export function EvidenceQuote({ ev, cat }: { ev: Ev; cat: CategoryData }) {
  return (
    <figure className="quote">
      <blockquote>{ev.sentence}</blockquote>
      <figcaption>
        {modelName(cat, ev.model_id)} 답변 · 질문 「{ev.question_text}」 · 측정 주 {cat.week_start ?? '알 수 없음'} ·{' '}
        <a href={ev.genrank_url} target="_blank" rel="noopener">
          GenRank 질문 페이지
        </a>
        {ev.source_url ? (
          <>
            {' '}
            ·{' '}
            <a href={ev.source_url} target="_blank" rel="noopener nofollow">
              AI가 인용한 출처
            </a>
          </>
        ) : null}
      </figcaption>
    </figure>
  );
}

export function EvidenceList({ list, cat, empty }: { list: Ev[]; cat: CategoryData; empty?: string }) {
  if (list.length === 0) return <p className="muted">{empty ?? '이번 주에 실을 근거 문장이 없습니다.'}</p>;
  return (
    <>
      {list.map((ev, i) => (
        <EvidenceQuote key={i} ev={ev} cat={cat} />
      ))}
    </>
  );
}
