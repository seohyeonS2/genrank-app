import type { QuoteView } from '@/lib/view';

/** AI가 실제로 쓴 문장. 어느 AI가 어떤 질문에 답했는지와 GenRank 원문 링크를 붙인다 */
export function Quote({ q, big = false }: { q: QuoteView; big?: boolean }) {
  return (
    <figure className={big ? 'quote quote-big' : 'quote'}>
      <blockquote>{q.sentence}</blockquote>
      <figcaption>
        <span>
          {q.model}, 질문 「{q.question}」
        </span>
        <span className="quote-links">
          <a href={q.url} target="_blank" rel="noopener">
            GenRank에서 원문 보기
          </a>
          {q.source ? (
            <a href={q.source} target="_blank" rel="noopener nofollow">
              AI가 인용한 글
            </a>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}
