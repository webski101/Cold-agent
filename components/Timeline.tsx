'use client';
import { useEffect, useState } from 'react';
import type { Row } from '@/lib/evidence';
const F = [['all', 'Every step'], ['onboarding', 'Onboarding only'], ['hard', 'Friction 3 or more'], ['wall', 'Walls'], ['shot', 'With screenshots']] as const;
const ok = (r: Row, f: string) => f === 'all' || (f === 'onboarding' && r.friction !== null) || (f === 'hard' && (r.friction ?? 0) >= 3) || (f === 'wall' && r.kind === 'wall') || (f === 'shot' && !!r.shot);
const dur = (ms: number) => (ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
export function Timeline({ rows }: { rows: Row[] }) {
  const [f, setF] = useState<string>('onboarding'), [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const go = () => { const id = location.hash.slice(1); if (!/^S\d{4}$/.test(id)) return; setF(c => { const r = rows.find(x => x.id === id); return r && !ok(r, c) ? 'all' : c; }); setOpen(o => ({ ...o, [id]: true })); setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 60); };
    go(); addEventListener('hashchange', go); return () => removeEventListener('hashchange', go);
  }, [rows]);
  const shown = rows.filter(r => ok(r, f));
  return (
    <div>
      <div className="tabs" role="group" aria-label="Filter steps">
        {F.map(([k, l]) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{l} <small>{rows.filter(r => ok(r, k)).length}</small></button>)}
      </div>
      <ol className="steps">
        {shown.map(r => (
          <li key={r.id} id={r.id} className={r.kind === 'wall' || (r.friction ?? 0) >= 4 ? 'bad' : ''}>
            <details open={!!open[r.id]} onToggle={e => { const v = (e.target as HTMLDetailsElement).open; setOpen(o => (!!o[r.id] === v ? o : { ...o, [r.id]: v })); }}>
              <summary>
                <time dateTime={r.start}>{r.start.slice(11, 19)}</time>
                <span className="t">{r.kind === 'wall' ? 'Wall: ' : r.kind === 'decision' ? 'Decision: ' : r.kind === 'disclosure' ? 'Disclosure: ' : ''}{r.title}</span>
                <span className="fr">{r.friction !== null ? <><span className="pips" aria-hidden>{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= r.friction! ? 'on' : ''} />)}</span><span className="sr">friction {r.friction} of 5</span></> : null}</span>
                <span className="num d">{r.exit === null ? '' : dur(r.ms)}</span>
              </summary>
              <div className="body">
                <div>
                  {r.exit === null ? <p>{r.action}</p> : <>
                    {r.title !== r.intent && <p><b>Intent.</b> {r.intent}.</p>}
                    {r.why && <p><b>Friction {r.friction} of 5.</b> {r.why}{r.retries ? ` Retries: ${r.retries}.` : ''}</p>}
                    <pre className="term"><b>$ {r.action.length > 420 ? r.action.slice(0, 420) + ' …' : r.action}</b>{'\n'}{r.output || '(no output)'}{r.more ? '\n…' : ''}<i>{`\n[exit ${r.exit}]`}</i></pre>
                  </>}
                  <p className="meta">{r.id} · {r.start.slice(0, 19).replace('T', ' ')} UTC · hash {r.hash.slice(0, 16)}…{r.exit !== null && <> · <a href={`/evidence/logs/${r.id}.json`}>full log</a></>}</p>
                </div>
                {r.shot && <a href={r.shot}><img src={r.shot} loading="lazy" width={1280} height={860} alt={`Screenshot taken at step ${r.id}: ${r.title}`} /></a>}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
