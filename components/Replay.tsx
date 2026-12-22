'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
export type Cast = { id: string; name: string; cmd: string; ms: number; exit: string; timed: [number, string][] };
const fmt = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
export function Replay({ casts }: { casts: Cast[] }) {
  const [i, setI] = useState(0), [t, setT] = useState(casts[0].ms), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1);
  const c = casts[i], box = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), raf = 0;
    const tick = (n: number) => { const d = (n - last) * speed; last = n; setT(p => { const x = Math.min(c.ms, p + d); if (x >= c.ms) setPlaying(false); return x; }); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [playing, speed, c]);
  const text = useMemo(() => c.timed.filter(([at]) => at <= t).map(([, s]) => s).join(''), [c, t]);
  useEffect(() => { if (playing && box.current) box.current.scrollTop = box.current.scrollHeight; }, [text, playing]);
  const pick = (n: number) => { setI(n); setT(casts[n].ms); setPlaying(false); };
  return (
    <div className="replay">
      <div className="tabs" role="group" aria-label="Choose a recorded command">
        {casts.map((x, n) => <button key={x.id} aria-pressed={n === i} onClick={() => pick(n)}>{x.name}</button>)}
      </div>
      <pre ref={box} className="term" tabIndex={0} aria-label={`Output of ${c.cmd}`}><b>$ {c.cmd}</b>{'\n'}{text}{t >= c.ms ? <i>{`\n[exit ${c.exit} after ${fmt(c.ms)}]`}</i> : <i>{'▌'}</i>}</pre>
      <div className="ctl">
        <button onClick={() => { if (playing) setPlaying(false); else { if (t >= c.ms) setT(0); setPlaying(true); } }}>{playing ? 'Pause' : t >= c.ms ? 'Replay' : 'Resume'}</button>
        <input type="range" id="scrub" aria-label="Position" min={0} max={c.ms} value={Math.round(t)} onChange={e => { setPlaying(false); setT(+e.target.value); }} />
        <span className="num">{fmt(t)} / {fmt(c.ms)}</span>
        <button aria-label="Playback speed" onClick={() => setSpeed(s => (s === 1 ? 5 : 1))}>{speed}x</button>
        <a className="ref" href={`#${c.id}`}>{c.id}</a>
      </div>
    </div>
  );
}
