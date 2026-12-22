import crypto from 'node:crypto';
export const sha = b => crypto.createHash('sha256').update(b).digest('hex');
// Canonical form: JSON with recursively sorted keys, without the "hash" field.
const sort = v => Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v;
export const hashStep = ({ hash, ...rest }) => sha(JSON.stringify(sort(rest)));
export const GENESIS = '0'.repeat(64);
