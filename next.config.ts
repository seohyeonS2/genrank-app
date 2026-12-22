import type { NextConfig } from 'next';

// GitHub Pages(https://seohyeons2.github.io/genrank-app/)는 BASE_PATH=/genrank-app 으로 빌드한다.
// 로컬(npm run dev, npm run build)은 BASE_PATH 없이 루트(/)에서 돈다.
const basePath = (process.env.BASE_PATH || '').replace(/\/$/, '');

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
