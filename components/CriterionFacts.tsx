import type { CategoryData, Criterion } from '@/lib/types';
import { modelName, pct } from '@/lib/data';

export function weekChange(c: Criterion, cat: CategoryData): string {
  if (!cat.previous_week) return '지난주 측정 없음';
  if (c.previous_answers === null) return `지난주(${cat.previous_week}) 기록 없음`;
  if (c.previous_answers === c.answers) return `지난주와 같음(${c.previous_answers}개)`;
  const dir = c.answers > c.previous_answers ? '늘었음' : '줄었음';
  return `지난주 ${c.previous_answers}개 → 이번 주 ${c.answers}개로 ${dir}`;
}

/** 두 주의 GenRank 방법론 버전이 다르면 작게 적는다 */
export function MethodNote({ cat }: { cat: CategoryData }) {
  const prev = cat.previous_methodology_version;
  if (!cat.previous_week || !prev || prev === cat.methodology_version) return null;
  return (
    <span className="method-note">
      {' '}
      (지난주 방법론 {prev}, 이번 주 {cat.methodology_version})
    </span>
  );
}

export function CriterionFacts({ c, cat }: { c: Criterion; cat: CategoryData }) {
  return (
    <ul className="facts">
      <li>
        <b>언급 비율</b> 답변 {cat.answers_total}개 중 {c.answers}개({pct(c.share)})
      </li>
      <li>
        <b>지난주 대비</b> {weekChange(c, cat)}
        <MethodNote cat={cat} />
      </li>
      <li>
        <b>브랜드와 묶인 답변</b>{' '}
        {c.tied_share === null ? '알 수 없음' : `${pct(c.tied_share)}`}
        {c.brands.length === 0 ? ' · 이 기준과 같은 문장·항목에 나온 브랜드 없음' : ` · 함께 나온 브랜드 ${c.brands.length}곳`}
      </li>
    </ul>
  );
}

export function ByModelTable({ c, cat }: { c: Criterion; cat: CategoryData }) {
  if (c.by_model.length === 0) return <p className="muted small">AI별 기록이 없습니다.</p>;
  return (
    <table className="bymodel">
      <caption className="sr-only">AI별로 이 기준을 말한 답변 수</caption>
      <thead>
        <tr>
          <th scope="col">AI</th>
          <th scope="col" style={{ textAlign: 'right' }}>
            말한 답변
          </th>
          <th scope="col" aria-hidden="true"></th>
        </tr>
      </thead>
      <tbody>
        {c.by_model.map((m) => (
          <tr key={m.model_id}>
            <td className="name">{modelName(cat, m.model_id)}</td>
            <td className="num">
              {m.of}개 중 {m.answers}개
            </td>
            <td style={{ width: '40%' }} aria-hidden="true">
              <span className="bar-track">
                <span className="bar" style={{ width: m.of > 0 ? `${(m.answers / m.of) * 100}%` : 0 }} />
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
