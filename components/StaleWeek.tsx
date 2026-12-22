'use client';
import { useEffect, useState } from 'react';

function daysBetween(from: string, to: string): number {
  return Math.floor((Date.parse(to) - Date.parse(from)) / 86400000);
}

/** 측정 주가 오래됐으면 알린다. 빌드한 날 기준으로 먼저 그리고, 브라우저에서 오늘 날짜로 다시 본다. */
export function StaleWeek({ week, buildDate, days }: { week: string; buildDate: string; days: number }) {
  const [today, setToday] = useState(buildDate);
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const age = daysBetween(week, today);
  if (!(age > days)) return null;
  return (
    <div className="banner banner-warn" role="alert">
      <strong>측정 주가 오래됐습니다.</strong> 이 화면은 {week} 주 측정 결과이며, 그 뒤 {age}일 동안 새 결과가 들어오지 않았습니다.
      지금 AI 답변과 다를 수 있습니다.
    </div>
  );
}
