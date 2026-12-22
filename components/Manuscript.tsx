'use client';
import { useState } from 'react';
import { partsText, type Part } from '@/lib/draft';
import type { RowView } from '@/lib/view';
import { Parts } from './Parts';
import { Quote } from './Quote';

export type Sentence = { row: RowView; parts: Part[] };
export type Blank = { rowId: string; slot: string; label: string };

async function copyText(text: string, near: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 대화 상자가 열려 있으면 바깥 요소는 선택되지 않으므로 버튼 옆에 잠깐 넣는다
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0';
    near.parentElement?.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export function Manuscript({
  sentences,
  blanks,
  sample,
  onFill,
  onReset,
}: {
  sentences: Sentence[];
  blanks: Blank[];
  sample: Part[] | null;
  onFill: (b: Blank) => void;
  onReset: () => void;
}) {
  const text = sentences.map((s) => partsText(s.parts)).join(' ');
  const [open, setOpen] = useState<string | null>(null);
  // 어떤 글을 복사했는지 함께 두어, 글이 바뀌면 안내가 저절로 사라지게 한다
  const [status, setStatus] = useState<{ kind: 'copied' | 'failed' | 'ask'; text: string } | null>(null);
  const state = status?.text === text ? status.kind : null;
  const shown = sentences.find((s) => s.row.id === open);

  async function copy(el: HTMLElement) {
    setStatus({ kind: (await copyText(text, el)) ? 'copied' : 'failed', text });
  }

  return (
    <div className="ms">
      <div className="ms-head">
        <h2>첫 문단</h2>
        {sentences.length > 0 ? <span>{text.length}자</span> : null}
      </div>

      {sentences.length === 0 ? (
        <div className="paper">
          <p className="paper-text paper-sample">{sample ? <Parts parts={sample} /> : null}</p>
          <p className="paper-hint">{sample ? '예시입니다. 기준을 체크하면 이 자리에 우리 상품의 문장이 들어갑니다.' : '기준을 체크하면 이 자리에 문장이 들어갑니다.'}</p>
        </div>
      ) : (
        <>
          <div className="paper">
            <p className="paper-text" data-testid="draft">
              {sentences.map((s, i) => (
                <span key={s.row.id}>
                  {i > 0 ? ' ' : null}
                  <span
                    role="button"
                    tabIndex={0}
                    aria-expanded={open === s.row.id}
                    className="sentence"
                    onClick={(e) => {
                      const slot = (e.target as HTMLElement).dataset.slot;
                      const blank = slot && blanks.find((b) => b.slot === slot && (b.rowId === s.row.id || b.rowId === ''));
                      if (blank) onFill(blank);
                      else setOpen(open === s.row.id ? null : s.row.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' && e.key !== ' ') return;
                      e.preventDefault();
                      setOpen(open === s.row.id ? null : s.row.id);
                    }}
                  >
                    <Parts parts={s.parts} />
                  </span>
                </span>
              ))}
            </p>
          </div>

          {shown ? (
            <div className="ms-why">
              <h3>이 문장의 근거: {shown.row.name}</h3>
              {shown.row.quotes[0] ? <Quote q={shown.row.quotes[0]} /> : <p>이번 주에 실을 근거 문장이 없습니다.</p>}
            </div>
          ) : (
            <p className="ms-tip">문장을 누르면 그 문장의 근거가 보입니다.</p>
          )}

          {state === 'ask' ? (
            <div className="ms-ask" role="alert">
              <p>
                <strong>빈칸 {blanks.length}개가 남았습니다: {blanks.map((b) => b.label).join(', ')}.</strong> 이대로 복사하면 [{blanks[0]?.label}]처럼 남습니다.
              </p>
              <div className="actions">
                <button type="button" className="btn" onClick={() => onFill(blanks[0])}>
                  빈칸 채우기
                </button>
                <button type="button" className="btn btn-line" onClick={(e) => copy(e.currentTarget)}>
                  빈칸째 복사
                </button>
              </div>
            </div>
          ) : (
            <div className="actions">
              <button
                type="button"
                className="btn"
                onClick={(e) => (blanks.length > 0 ? setStatus({ kind: 'ask', text }) : copy(e.currentTarget))}
              >
                문단 복사
              </button>
              <button type="button" className="btn btn-line" onClick={onReset}>
                모두 지우기
              </button>
            </div>
          )}
          <p className="ms-status" role="status">
            {state === 'copied' ? '복사했습니다. 상세페이지 편집기에 붙여 넣으세요.' : null}
            {state === 'failed' ? '복사하지 못했습니다. 문단을 길게 눌러 직접 선택해 주세요.' : null}
          </p>
        </>
      )}
      <p className="ms-tip">적은 내용은 이 기기 브라우저에만 저장됩니다.</p>
    </div>
  );
}
