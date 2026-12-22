// GitHub Pages처럼 하위 경로(/genrank-app)에 올릴 때 내부 링크 앞에 붙인다. 로컬에서는 빈 문자열.
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

/** 사이트 안 경로('/c/x/')에 basePath를 붙인다 */
export const p = (path: string) => `${BASE_PATH}${path}`;
