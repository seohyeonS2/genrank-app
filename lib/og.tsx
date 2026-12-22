// og:image 는 빌드할 때 PNG로 만든다. 한글 글꼴은 pretendard 패키지(OFL)의 OTF를 쓴다.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

let fonts: { bold: Buffer; regular: Buffer } | null = null;
function loadFonts() {
  if (!fonts) {
    const dir = join(process.cwd(), 'node_modules', 'pretendard', 'dist', 'public', 'static');
    fonts = { bold: readFileSync(join(dir, 'Pretendard-Bold.otf')), regular: readFileSync(join(dir, 'Pretendard-Regular.otf')) };
  }
  return fonts;
}

export function ogImage({ kicker, title, lines, foot }: { kicker: string; title: string; lines: string[]; foot: string }) {
  const f = loadFonts();
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#ffffff',
          color: '#16201b',
          padding: '64px 72px',
          fontFamily: 'Pretendard',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 30, color: '#0f5a41', fontWeight: 700 }}>{kicker}</div>
          <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.25, marginTop: 18 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28 }}>
            {lines.map((l, i) => (
              <div key={i} style={{ fontSize: 32, lineHeight: 1.5, color: '#33403a' }}>
                {l}
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 26, color: '#56635c', borderTop: '2px solid #a9c9b8', paddingTop: 20 }}>{foot}</div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Pretendard', data: f.bold, weight: 700, style: 'normal' },
        { name: 'Pretendard', data: f.regular, weight: 400, style: 'normal' },
      ],
    },
  );
}
