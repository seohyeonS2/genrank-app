import { p } from '@/lib/paths';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE_URL } from '@/lib/data';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'AI가 말하는 구매 기준: 상세페이지 첫 문단 쓰기 전에',
    template: '%s · AI가 말하는 구매 기준',
  },
  description:
    '상세페이지를 쓰기 전, AI 6곳이 이 업종 상품을 추천할 때 대는 이유(구매 기준)를 GenRank.com 측정 답변에서 모아 보고, 우리 상품이 실제로 충족하는 기준만으로 첫 문단 초안을 만듭니다.',
  robots: { index: true, follow: true },
  openGraph: { url: '/', images: [{ url: '/og/home.png', width: 1200, height: 630 }], locale: 'ko_KR', siteName: 'AI가 말하는 구매 기준', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="site-head">
          <div className="wrap">
            <a href={p("/")} className="site-name">
              AI가 말하는 구매 기준
            </a>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-foot">
          <div className="wrap">
            <p>
              출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>. AI 6곳의 답변을 매주
              측정한 GenRank 데이터를 읽어 만든 화면입니다. 방문자 브라우저는 GenRank API를 직접 부르지 않습니다.
            </p>
            <p>숫자는 AI 답변에 자주 나온 정도이며 품질이나 판매 순위가 아닙니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
