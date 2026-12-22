import { chain, step, secs } from '@/lib/evidence';
const LANES: [string, string][] = [['discovery', 'Read the docs'], ['cli', 'Install the CLI'], ['temporary', 'Deploy with no account'], ['inbox', 'Get an inbox'], ['signup', 'Sign up'], ['claim', 'Claim the deploy'], ['recovery', 'Ask for help'], ['plugin', 'Add the plugin'], ['mcp', 'Connect MCP']];
const RESULT: Record<string, [string, boolean]> = { discovery: ['found', true], cli: ['works', true], temporary: ['live', true], inbox: ['works', true], signup: ['refused', false], claim: ['refused', false], recovery: ['error 400', false], plugin: ['works', true], mcp: ['needs login', false] };
/** The run drawn to scale: every bar is a recorded step at its real time and length. */
export function Strip({ from, to }: { from: string; to: string }) {
  const a = Date.parse(step(from).start), b = Date.parse(step(to).end), pct = (t: number) => ((t - a) / (b - a)) * 100;
  const steps = chain.filter(s => s.exit_code !== null && Date.parse(s.start) >= a && Date.parse(s.end) <= b);
  const mins = Array.from({ length: Math.floor((b - a) / 60000) + 1 }, (_, i) => i);
  return (
    <figure className="strip">
      {LANES.map(([k, label]) => (
        <div className="lane" key={k}>
          <span className="lab">{label}</span>
          <div className="track">
            {mins.map(m => <i key={m} className="tick" style={{ left: `${pct(a + m * 60000)}%` }} />)}
            {steps.filter(s => s.phase === k).map(s => (
              <a key={s.id} href={`#${s.id}`} className={'bar' + (s.exit_code === 'SIGTERM' || s.exit_code === 124 ? ' wait' : '')} aria-label={`${s.id}: ${s.intent}, ${secs(s.duration_ms)}`} title={`${s.id} ${s.intent} (${secs(s.duration_ms)})`}
                style={{ left: `${pct(Date.parse(s.start))}%`, width: `${(s.duration_ms / (b - a)) * 100}%` }} />
            ))}
          </div>
          <span className={'res ' + (RESULT[k][1] ? 'yes' : 'no')}>{RESULT[k][0]}</span>
        </div>
      ))}
      <div className="lane axis"><span /><div className="track">{mins.filter(m => pct(a + m * 60000) < 92).map(m => <span key={m} style={{ left: `${pct(a + m * 60000)}%` }}>{m === 0 ? '0' : `${m} min`}</span>)}</div><span /></div>
      <figcaption>Drawn to scale from the log. Solid bars are work, hatched bars are a command waiting for a person. Select a bar to open that step.</figcaption>
    </figure>
  );
}
