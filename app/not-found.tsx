import { p } from '@/lib/paths';

export default function NotFound() {
  return (
    <div className="plain">
      <h1>찾는 페이지가 없습니다</h1>
      <p>주소가 바뀌었거나, 이번 주 측정에서 그 기준이 빠졌을 수 있습니다.</p>
      <div className="actions">
        <a className="btn" href={p('/')}>
          업종 고르러 가기
        </a>
      </div>
    </div>
  );
}
