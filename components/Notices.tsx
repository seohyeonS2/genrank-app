import type { Source } from '@/lib/types';
import { StaleWeek } from './StaleWeek';
import { BUILD_DATE, STALE_AFTER_DAYS } from '@/lib/data';

export function FixtureBanner({ source }: { source: Source }) {
  if (source !== 'fixture') return null;
  return (
    <div className="banner banner-fake" role="note">
      <strong>가짜 데이터로 보는 화면입니다.</strong> 실제 GenRank 측정 데이터가 들어오기 전 화면 확인용이며, 아래 숫자·문장·브랜드는
      사실이 아닙니다.
    </div>
  );
}

export function MissingData({ what }: { what: string }) {
  return (
    <div className="banner banner-warn" role="alert">
      <strong>{what} 데이터 파일이 없습니다.</strong> 이번 주 측정 결과가 아직 만들어지지 않았거나 파일을 읽지 못했습니다. 잠시 뒤 다시
      확인해 주세요.
    </div>
  );
}

export function WeekNotice({ week }: { week: string | null }) {
  if (!week)
    return (
      <div className="banner banner-warn" role="alert">
        측정 주 정보가 없습니다. 아래 숫자가 언제 것인지 확인할 수 없습니다.
      </div>
    );
  return <StaleWeek week={week} buildDate={BUILD_DATE} days={STALE_AFTER_DAYS} />;
}

export function Disclaimer({ gap = false }: { gap?: boolean }) {
  return (
    <p className="disclaimer">
      숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다.
      {gap ? ' 빈 기준이 잘 팔린다는 뜻은 아닙니다.' : null}
    </p>
  );
}
