import { BUILD_DATE, loadIndex, STALE_AFTER_DAYS } from '@/lib/data';
import { koDay } from '@/lib/format';
import type { CategoryData, Source } from '@/lib/types';
import { StaleWeek } from './StaleWeek';

export function MissingData({ what }: { what: string }) {
  return (
    <div className="notice" role="alert">
      <strong>{what} 데이터를 읽지 못했습니다.</strong> 이번 주 측정 결과가 아직 만들어지지 않았거나 파일이 빠졌습니다. 잠시 뒤 다시 열어 주세요.
    </div>
  );
}

/** 데이터 상태 안내. 가짜 데이터, 갱신 지연, 오래된 측정 주 순서로 하나씩만 알린다 */
export function DataNotice({ source, week }: { source: Source; week: string | null }) {
  const refresh = loadIndex().data?.refresh;
  return (
    <>
      {source === 'fixture' ? (
        <div className="notice" role="note">
          <strong>가짜 데이터로 보는 화면입니다.</strong> 아래 숫자·문장·브랜드는 사실이 아닙니다.
        </div>
      ) : null}
      {!week ? (
        <div className="notice" role="alert">
          측정 주 정보가 없습니다. 아래 숫자가 언제 것인지 확인할 수 없습니다.
        </div>
      ) : refresh?.status === 'stale' ? (
        <div className="notice" role="status">
          이번 주 측정을 아직 못 받아 지난주 데이터를 보여 줍니다. ({koDay(week)} 측정)
        </div>
      ) : (
        <StaleWeek week={week} buildDate={BUILD_DATE} days={STALE_AFTER_DAYS} />
      )}
    </>
  );
}

/** 측정 주·방법론·주의 문구는 페이지마다 여기 한 번만 적는다 */
export function About({ cat, note }: { cat: CategoryData; note?: string | null }) {
  const prev = cat.previous_methodology_version;
  return (
    <section className="about" aria-label="데이터 안내">
      <p>
        출처: GenRank.com{' '}
        <a href={cat.genrank_url} target="_blank" rel="noopener">
          {cat.name} 카테고리
        </a>
        . 측정 주 {cat.week_start ?? '알 수 없음'}
        {cat.previous_week ? `, 비교한 지난주 ${cat.previous_week}` : ''}. AI {cat.models.length}곳의 답변 {cat.answers_total}개.
        {cat.methodology_version ? ` GenRank 방법론 ${cat.methodology_version}` : ''}
        {cat.methodology_version && cat.previous_week && prev && prev !== cat.methodology_version ? `(지난주는 ${prev})` : ''}
        {cat.methodology_version ? '.' : ''}
      </p>
      <p>
        숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다. {note ?? ''}
      </p>
    </section>
  );
}
