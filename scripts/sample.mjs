// 업종마다 확인용 답변 12개(AI마다 2개)를 고정 시드로 뽑는다. 사전은 이 표본을 보지 않고 만든다.
import { loadCategory } from './load.mjs';
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
function hash(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h >>> 0; }
export function verificationSample(cat) {
  const r = rng(hash(cat.key) ^ 20261222);
  const byModel = {};
  for (const a of cat.answers) (byModel[a.model_id] ??= []).push(a);
  const out = [];
  for (const m of Object.keys(byModel).sort()) {
    const list = [...byModel[m]];
    for (let i = 0; i < 2 && list.length; i++) out.push(list.splice(Math.floor(r() * list.length), 1)[0]);
  }
  return out;
}
