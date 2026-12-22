import { p } from '@/lib/paths';

export default function NotFound() {
  return (
    <>
      <h1>찾는 페이지가 없습니다</h1>
      <p>업종이나 기준 주소가 바뀌었을 수 있습니다. 이번 주 측정에서 그 기준이 빠졌을 수도 있습니다.</p>
      <a className="more" href={p("/")}>
        업종 고르기로 가기
      </a>
    </>
  );
}
