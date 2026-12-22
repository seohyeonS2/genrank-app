import type { Metadata, Viewport } from 'next';
// Pretendard(OFL) 부분 글꼴. 화면에 쓰인 글자가 든 조각만 내려받는다.
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
import { loadIndex, SITE_URL } from '@/lib/data';
import { p } from '@/lib/paths';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '상세페이지 첫 문단 만들기: AI가 말하는 구매 기준',
    template: '%s · AI가 말하는 구매 기준',
  },
  description:
    'AI 6곳이 상품을 추천하며 대는 이유를 GenRank.com 측정 답변에서 모았습니다. 우리 상품이 갖춘 기준만 체크하고 사양을 적으면 상세페이지 첫 문단이 됩니다.',
  robots: { index: true, follow: true },
  openGraph: { url: '/', images: [{ url: '/og/home.png', width: 1200, height: 630 }], locale: 'ko_KR', siteName: 'AI가 말하는 구매 기준', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cats = loadIndex().data?.categories ?? [];
  return (
    <html lang="ko">
      <body>
        <header className="site-head">
          <div className="wrap">
            <a href={p('/')} className="site-name">
              AI가 말하는 구매 기준
            </a>
            <nav aria-label="업종">
              {cats.map((c) => (
                <a key={c.key} href={p(`/c/${c.key}/`)}>
                  {c.name}
                </a>
              ))}
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-foot">
          <div className="wrap">
            <p>
              출처:{' '}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">
                GenRank.com
              </a>
            </p>
            <p>
              <a href="https://github.com/seohyeonS2/genrank-app" target="_blank" rel="noopener">
                만든 방법과 코드
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
