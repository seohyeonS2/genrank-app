'use client';
import { useEffect, useRef, useState } from 'react';
import { exampleValue, PRODUCT, sentenceParts, slotKey } from '@/lib/draft';
import { p } from '@/lib/paths';
import type { RowView } from '@/lib/view';
import { Models, Share } from './Cells';
import { Manuscript, type Blank } from './Manuscript';
import { Quote } from './Quote';

type Saved = { product: string; checked: string[]; values: Record<string, string> };
const EMPTY: Saved = { product: '', checked: [], values: {} };
const TOP = 5;

const storageKey = (key: string) => `genrank-criteria:draft:v2:${key}`;

function read(key: string, ids: Set<string>): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey(key)) ?? '{}') as Partial<Saved>;
    return {
      product: typeof s.product === 'string' ? s.product : '',
      checked: Array.isArray(s.checked) ? s.checked.filter((id) => ids.has(id)) : [],
      values: s.values && typeof s.values === 'object' ? s.values : {},
    };
  } catch {
    return EMPTY;
  }
}

export function Workbench({
  categoryKey,
  categoryName,
  total,
  rows,
  children,
}: {
  categoryKey: string;
  categoryName: string;
  total: number;
  rows: RowView[];
  children?: React.ReactNode;
}) {
  const [work, setWork] = useState<Saved>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [undo, setUndo] = useState<Saved | null>(null);
  const [opened, setOpened] = useState<string[]>([]);
  const [showRest, setShowRest] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [jump, setJump] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const focusAfterClose = useRef<string | null>(null);

  // 저장한 내용을 불러오고, 기준 페이지에서 #pick=기준 으로 왔으면 그 기준을 체크한다
  useEffect(() => {
    const saved = read(categoryKey, new Set(rows.map((r) => r.id)));
    const pick = /^#pick=([a-z0-9-]+)$/.exec(window.location.hash)?.[1];
    const picked = pick && rows.some((r) => r.id === pick) ? pick : null;
    setWork(picked && !saved.checked.includes(picked) ? { ...saved, checked: [...saved.checked, picked] } : saved);
    setLoaded(true);
    if (picked) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setJump(picked);
    }
  }, [categoryKey, rows]);

  // 접혀 있던 줄이 체크되어 화면에 나온 뒤에 그 자리로 간다. 글꼴이 늦게 실려 밀려났으면 한 번 더 맞춘다
  useEffect(() => {
    const el = jump && document.getElementById(`k-${jump}`);
    if (!el) return;
    let live = true;
    el.scrollIntoView({ block: 'start' });
    document.fonts.ready.then(() => {
      const top = el.getBoundingClientRect().top;
      if (live && (top < 0 || top > window.innerHeight / 2)) el.scrollIntoView({ block: 'start' });
    });
    return () => {
      live = false;
    };
  }, [jump]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey(categoryKey), JSON.stringify(work));
    } catch {
      /* 저장 공간을 못 쓰면 이번 화면에서만 유지 */
    }
  }, [loaded, categoryKey, work]);

  useEffect(() => {
    if (sheet) dialog.current?.showModal();
  }, [sheet]);

  const update = (next: Partial<Saved>) => {
    setUndo(null);
    setWork((w) => ({ ...w, ...next }));
  };
  const toggle = (id: string) =>
    update({ checked: work.checked.includes(id) ? work.checked.filter((x) => x !== id) : [...work.checked, id] });
  const toggleOpen = (id: string) => setOpened((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  // 빈 기준을 앞에 두고, 나머지는 체크한 순서대로 쓴다
  const picked = work.checked.map((id) => rows.find((r) => r.id === id)).filter((r): r is RowView => !!r);
  const ordered = [...picked.filter((r) => r.gap), ...picked.filter((r) => !r.gap)];
  const sentences = ordered.map((row, i) => ({
    row,
    parts: sentenceParts(row.draft, (s) => work.values[slotKey(s)] ?? '', i === 0 ? work.product : undefined),
  }));
  const blanks: Blank[] = [];
  if (sentences.length > 0 && !work.product.trim()) blanks.push({ rowId: '', slot: PRODUCT, label: PRODUCT });
  for (const row of ordered)
    for (const s of row.draft.slots)
      if (!work.values[slotKey(s)]?.trim()) blanks.push({ rowId: row.id, slot: s.id, label: s.label });

  const gaps = rows.filter((r) => r.gap);
  const others = rows.filter((r) => !r.gap);
  const lead = gaps[0] ?? rows[0];
  const sample = lead ? sentenceParts(lead.draft, exampleValue, `우리 ${categoryName}`) : null;

  function focusField(id: string) {
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'center' });
  }
  function fill(b: Blank) {
    const id = b.rowId ? `s-${b.rowId}-${b.slot}` : 'product';
    if (sheet) {
      focusAfterClose.current = id;
      dialog.current?.close();
    } else focusField(id);
  }
  function reset() {
    setUndo(work);
    setWork(EMPTY);
    dialog.current?.close();
  }

  const manuscript = <Manuscript sentences={sentences} blanks={blanks} sample={sample} onFill={fill} onReset={reset} />;

  const slots = (row: RowView) =>
    work.checked.includes(row.id) && row.draft.slots.length > 0 ? (
      <div className="slots">
        {row.draft.slots.map((s) => (
          <label key={s.id}>
            <span>
              {s.label}
              {s.required ? null : ' (선택)'}
            </span>
            <input
              id={`s-${row.id}-${s.id}`}
              type="text"
              value={work.values[slotKey(s)] ?? ''}
              onChange={(e) => update({ values: { ...work.values, [slotKey(s)]: e.target.value } })}
              placeholder={s.placeholder}
              maxLength={80}
              autoComplete="off"
            />
          </label>
        ))}
      </div>
    ) : null;

  const detail = (row: RowView, quotes: RowView['quotes']) => (
    <div className="detail" id={`d-${row.id}`} hidden={!opened.includes(row.id)}>
      <p>
        {row.summary} {row.week}
      </p>
      {quotes.map((q, i) => (
        <Quote key={i} q={q} />
      ))}
      <h4>AI별로 말한 답변</h4>
      <Models list={row.models} />
      <a className="go" href={p(`/c/${categoryKey}/${row.id}/`)}>
        함께 나온 브랜드와 가격 예시
      </a>
    </div>
  );

  return (
    <div className="bench">
      <div className="bench-main">
        <label className="product">
          <span>상품명</span>
          <input
            id="product"
            type="text"
            value={work.product}
            onChange={(e) => update({ product: e.target.value })}
            placeholder="상세페이지에 쓸 이름"
            maxLength={60}
            autoComplete="off"
          />
        </label>
        {undo ? (
          <p className="undo" role="status">
            모두 지웠습니다.{' '}
            <button
              type="button"
              className="linkish"
              onClick={() => {
                setWork(undo);
                setUndo(null);
              }}
            >
              되돌리기
            </button>
          </p>
        ) : null}

        {gaps.map((row) => (
          <section key={row.id} className="gap" id={`k-${row.id}`} aria-labelledby={`h-${row.id}`}>
            <p className="gap-kicker">빈 기준: AI는 자주 말하는데 브랜드 이름은 잘 붙지 않는 이유</p>
            <h2 id={`h-${row.id}`}>{row.name}</h2>
            <Share total={total} said={row.answers} tied={row.tied} gap />
            {row.quotes[0] ? <Quote q={row.quotes[0]} big /> : null}
            <label className="gap-check">
              <input type="checkbox" checked={work.checked.includes(row.id)} onChange={() => toggle(row.id)} />
              <span>우리 상품이 갖췄습니다</span>
            </label>
            {slots(row)}
            <button type="button" className="more" aria-expanded={opened.includes(row.id)} aria-controls={`d-${row.id}`} onClick={() => toggleOpen(row.id)}>
              {opened.includes(row.id) ? '근거 접기' : '근거와 AI별 차이 더 보기'}
            </button>
            {detail(row, row.quotes.slice(1))}
          </section>
        ))}

        <h2 className="list-title">{gaps.length > 0 ? 'AI가 많이 말한 다른 기준' : 'AI가 많이 말한 기준'}</h2>
        <p className="list-lead">
          {gaps.length === 0 ? '이번 주에는 빈 기준이 없습니다. ' : ''}우리 상품이 실제로 갖춘 것만 체크하세요. 이름을 누르면 근거가 보입니다.
        </p>
        <ul className="rows">
          {others.map((row, i) => {
            const on = work.checked.includes(row.id);
            const isOpen = opened.includes(row.id);
            return (
              <li key={row.id} id={`k-${row.id}`} hidden={i >= TOP && !showRest && !on}>
                <div className="row">
                  <label className="row-check">
                    <input type="checkbox" checked={on} onChange={() => toggle(row.id)} aria-label={`${row.name}: 우리 상품이 갖췄습니다`} />
                  </label>
                  <button type="button" className="row-name" aria-expanded={isOpen} aria-controls={`d-${row.id}`} onClick={() => toggleOpen(row.id)}>
                    <span className="row-title">{row.name}</span>
                    <span className="row-count">
                      {total}개 중 <b>{row.answers}개</b>
                    </span>
                    <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  </button>
                </div>
                {slots(row)}
                {detail(row, row.quotes)}
              </li>
            );
          })}
        </ul>
        {others.length > TOP ? (
          <button type="button" className="more" aria-expanded={showRest} onClick={() => setShowRest(!showRest)}>
            {showRest ? '많이 나온 5개만 보기' : `나머지 기준 ${others.length - TOP}개 더 보기`}
          </button>
        ) : null}
        {children}
      </div>

      <aside className="bench-side" aria-label="첫 문단 원고">
        {manuscript}
      </aside>

      <div className="bar">
        <button type="button" className="btn" aria-haspopup="dialog" onClick={() => setSheet(true)}>
          {ordered.length > 0 ? `첫 문단 보기 (기준 ${ordered.length}개)` : '첫 문단 예시 보기'}
          {blanks.length > 0 ? <small>빈칸 {blanks.length}개</small> : null}
        </button>
      </div>
      <dialog
        ref={dialog}
        className="sheet"
        aria-label="첫 문단 원고"
        onClose={() => {
          setSheet(false);
          const id = focusAfterClose.current;
          focusAfterClose.current = null;
          if (id) requestAnimationFrame(() => focusField(id));
        }}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {sheet ? (
          <div className="sheet-in">
            <button type="button" className="sheet-close" onClick={() => dialog.current?.close()}>
              닫기
            </button>
            {manuscript}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
