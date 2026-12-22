'use client';
import { useEffect, useMemo, useState } from 'react';
import { buildDraft, placeholders } from '@/lib/draft';

type Item = { id: string; name: string; summary: string; draft_sentence: string; gap: boolean; shareText: string };

const storageKey = (key: string) => `genrank-criteria:draft:v1:${key}`;

function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\{[^{}]+\})/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\{[^{}]+\}$/.test(p) ? (
          <mark key={i} className="slot">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
}

export function DraftBuilder({ categoryKey, categoryName, items }: { categoryKey: string; categoryName: string; items: Item[] }) {
  const [product, setProduct] = useState('');
  const [checked, setChecked] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<'' | 'copied' | 'failed'>('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(categoryKey));
      if (raw) {
        const saved = JSON.parse(raw) as { product?: string; checked?: string[] };
        const ids = new Set(items.map((i) => i.id));
        setProduct(saved.product ?? '');
        setChecked((saved.checked ?? []).filter((id) => ids.has(id)));
      }
    } catch {
      /* 저장값이 깨졌으면 무시 */
    }
    setLoaded(true);
  }, [categoryKey, items]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey(categoryKey), JSON.stringify({ product, checked }));
    } catch {
      /* 저장 공간을 못 쓰면 이번 화면에서만 유지 */
    }
  }, [loaded, categoryKey, product, checked]);

  const chosen = items.filter((i) => checked.includes(i.id));
  const draft = useMemo(() => buildDraft(chosen.map((c) => c.draft_sentence), product), [chosen, product]);
  const slots = placeholders(draft);

  function toggle(id: string) {
    setStatus('');
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function reset() {
    setProduct('');
    setChecked([]);
    setStatus('');
    try {
      localStorage.removeItem(storageKey(categoryKey));
    } catch {
      /* noop */
    }
  }

  if (items.length === 0) {
    return <p className="muted">이번 주에는 초안에 쓸 기준이 없습니다.</p>;
  }

  return (
    <div className="draft">
      <label className="field">
        <span className="field-label">상품명</span>
        <input
          type="text"
          value={product}
          onChange={(e) => {
            setStatus('');
            setProduct(e.target.value);
          }}
          placeholder={`예: 우리 ${categoryName} 상품 이름`}
          maxLength={60}
          autoComplete="off"
        />
      </label>

      <fieldset className="checks">
        <legend>우리 상품이 실제로 충족하는 기준만 체크하세요</legend>
        <p className="muted small">체크한 기준만 문장이 됩니다. 확인하지 못한 기준은 체크하지 마세요.</p>
        {items.map((it) => (
          <label key={it.id} className="check">
            <input type="checkbox" checked={checked.includes(it.id)} onChange={() => toggle(it.id)} />
            <span>
              <span className="check-name">{it.name}</span>
              <span className="check-meta">
                {' '}
                · 답변 {it.shareText}
                {it.gap ? ' · 빈 기준 후보' : ''}
              </span>
              {it.summary ? <span className="check-summary">{it.summary}</span> : null}
            </span>
          </label>
        ))}
      </fieldset>

      <div className="draft-out" aria-live="polite">
        <p className="field-label">첫 문단 초안</p>
        {chosen.length === 0 ? (
          <p className="muted">위에서 기준을 하나 이상 체크하면 여기에 문단이 만들어집니다.</p>
        ) : (
          <>
            <p className="draft-text">
              <Highlighted text={draft} />
            </p>
            {slots.length > 0 ? (
              <p className="small">
                <mark className="slot">{'{ }'}</mark> 자리는 직접 채워 주세요: {slots.join(', ')}
              </p>
            ) : null}
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={async () => setStatus((await copyText(draft)) ? 'copied' : 'failed')}
              >
                문단 복사
              </button>
              <button type="button" className="btn btn-plain" onClick={reset}>
                체크 모두 지우기
              </button>
            </div>
            {status === 'copied' ? <p className="ok small" role="status">복사했습니다. 상세페이지 편집기에 붙여 넣으세요.</p> : null}
            {status === 'failed' ? (
              <p className="warn small" role="alert">
                복사하지 못했습니다. 문단을 길게 눌러 직접 선택해 주세요.
              </p>
            ) : null}
          </>
        )}
        <p className="muted small">상품명과 체크는 이 기기의 브라우저에만 저장되고 어디로도 보내지 않습니다.</p>
      </div>
    </div>
  );
}
