'use client';
import { p } from '@/lib/paths';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="plain">
      <h1>화면을 그리다 문제가 생겼습니다</h1>
      <p>적어 둔 상품명과 사양은 이 기기에 남아 있습니다. 다시 열어도 같으면 홈에서 업종을 다시 골라 주세요.</p>
      <div className="actions">
        <button type="button" className="btn" onClick={() => retry()}>
          다시 열기
        </button>
        <a className="btn btn-line" href={p('/')}>
          홈으로
        </a>
      </div>
    </div>
  );
}
