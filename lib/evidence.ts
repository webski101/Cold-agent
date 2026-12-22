import fs from 'node:fs';
import path from 'node:path';

export type Step = {
  id: string; start: string; end: string; duration_ms: number; phase: string; kind: string; intent: string; action: string;
  exit_code: number | string | null; output_file: string | null; artifacts: { path: string; sha256: string }[]; prev_hash: string; hash: string;
  ref?: string; friction?: number; retries?: number; title?: string | null;
};
export type Row = {
  id: string; start: string; end: string; ms: number; phase: string; kind: string; title: string; intent: string; action: string; exit: string | null;
  friction: number | null; retries: number; why: string | null; output: string; more: boolean; shot: string | null; hash: string;
};
const EV = path.join(process.cwd(), 'evidence');
const json = <T,>(f: string): T | null => (fs.existsSync(path.join(EV, f)) ? JSON.parse(fs.readFileSync(path.join(EV, f), 'utf8')) : null);

export const chain: Step[] = fs.readFileSync(path.join(EV, 'steps.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
export const byId = new Map(chain.map(s => [s.id, s]));
export const head = chain[chain.length - 1];

/** Every citation goes through here, so the build fails if the site cites a step that does not exist. */
export function step(id: string): Step {
  const s = byId.get(id);
  if (!s) throw new Error(`Site cites ${id}, which is not in evidence/steps.jsonl`);
  return s;
}
export const log = (id: string) => json<{ output: string; timed: [number, string][] }>(`logs/${step(id).id}.json`)!;
export const usage = json<{ measured_at: string; requests: number; models: Record<string, number>; total_tokens: number; tokens: Record<string, number>; estimated_usd: number; price_source: string }>('usage.json')!;
export const anchor = json<{ step: string; hash: string; tx: string; block: string; address: string; fee_eth: string; time: string }>('anchor.json');
export const site = json<{ url: string; expiresAt: number | null }>('site.json') ?? { url: 'http://localhost:3000', expiresAt: null };

const scores = new Map(chain.filter(s => s.kind === 'score').map(s => [s.ref!, s]));
export const rows: Row[] = chain.filter(s => s.kind !== 'score').map(s => {
  const sc = scores.get(s.id), full = s.output_file ? log(s.id).output.trim() : '';
  return {
    id: s.id, start: s.start, end: s.end, ms: s.duration_ms, phase: s.phase, kind: s.kind, title: sc?.title || s.intent, intent: s.intent, action: s.action,
    exit: s.exit_code === null ? null : String(s.exit_code), friction: sc?.friction ?? null, retries: sc?.retries ?? 0, why: sc?.action ?? null,
    output: full.slice(0, 1400), more: full.length > 1400, shot: s.artifacts[0]?.path.replace('evidence/', '/evidence/') ?? null, hash: s.hash,
  };
});
export const secs = (ms: number) => (ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
export const span = (a: string, b: string) => Date.parse(step(b).end) - Date.parse(step(a).start);
