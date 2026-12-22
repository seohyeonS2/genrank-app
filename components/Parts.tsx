import type { Part } from '@/lib/draft';

/** 문장 조각. 채운 사양은 밑줄, 빈칸은 네모 칸으로 보인다 */
export function Parts({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.kind === 'text' ? (
          <span key={i}>{p.text}</span>
        ) : p.kind === 'value' ? (
          <span key={i} className="filled">
            {p.text}
          </span>
        ) : (
          <span key={i} className="blank" data-slot={p.slot}>
            {p.text}
          </span>
        ),
      )}
    </>
  );
}
