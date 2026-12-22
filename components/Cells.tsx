import { Fragment } from 'react';

/** 원고지 한 칸 = AI 답변 한 개. 진한 칸은 브랜드·제품과 함께, 연한 칸은 말하기만 한 답변 */
export function Cells({ total, said, tied = 0, perRow = 24 }: { total: number; said: number; tied?: number; perRow?: number }) {
  const rows = Math.max(1, Math.ceil(total / perRow));
  const cols = Math.min(total, perRow) || 1;
  return (
    <svg className="cells" viewBox={`0 0 ${cols * 10} ${rows * 10}`} aria-hidden="true" focusable="false">
      {Array.from({ length: total }, (_, i) => (
        <rect
          key={i}
          x={(i % perRow) * 10 + 0.75}
          y={Math.floor(i / perRow) * 10 + 0.75}
          width="8.5"
          height="8.5"
          className={i < tied ? 'cell-tied' : i < said ? 'cell-said' : 'cell-none'}
        />
      ))}
    </svg>
  );
}

export function Models({ list }: { list: { name: string; answers: number; of: number }[] }) {
  if (list.length === 0) return <p className="muted">AI별 기록이 없습니다.</p>;
  return (
    <dl className="models">
      {list.map((m) => (
        <Fragment key={m.name}>
          <dt>{m.name}</dt>
          <dd>
            <Cells total={m.of} said={m.answers} perRow={8} />
            <span>
              {m.of}개 중 <b>{m.answers}개</b>
            </span>
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** 두 분모를 한 번에: 전체 중 몇 개가 말했고, 그중 몇 개가 브랜드·제품과 함께였나 */
export function Share({ total, said, tied, gap }: { total: number; said: number; tied: number; gap: boolean }) {
  return (
    <div className="share">
      <p>
        AI 답변 {total}개 중 <b>{said}개</b>가 이 이유를 말했습니다. 그 {said}개 중 <b>{tied}개</b>
        {gap ? '만' : '는'} 브랜드·제품과 함께였습니다.
      </p>
      <Cells total={total} said={said} tied={tied} />
      <p className="cells-key">
        <i className="key-tied" /> 브랜드·제품과 함께 <i className="key-said" /> 고르는 법으로만 <i className="key-none" /> 말하지 않음
      </p>
    </div>
  );
}
