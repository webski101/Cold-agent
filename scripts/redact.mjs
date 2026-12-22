// Redaction rules. Exact secret values live outside the repo, in $SECRETS_FILE.
import fs from 'node:fs';
export function secretValues() {
  const v = [];
  for (const k of ['AGENT_WALLET_PK', 'PINATA_JWT', 'AGENTMAIL_API_KEY', 'SMS_RELAY_URL', 'BASE_RPC_URL']) {
    const x = process.env[k];
    if (x) { v.push([x, k]); if (x.startsWith('0x')) v.push([x.slice(2), k]); }
  }
  const f = process.env.SECRETS_FILE;
  if (f && fs.existsSync(f)) for (const [label, x] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) if (x) v.push([String(x), label]);
  return v.sort((a, b) => b[0].length - a[0].length);
}
export function redact(s) {
  for (const [x, label] of secretValues()) s = s.split(x).join(`[REDACTED:${label}]`);
  return s
    .replace(/((?:code|token|otp|email)(?:%3D|%253D))(?!\[)[^&\s"'\\%]+/gi, '$1[REDACTED:field]')
    .replace(/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b(?=[^-\w]|$)/g, m => /[A-Z]/.test(m) ? '[REDACTED:device-code]' : m)
    .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}/g, '[REDACTED:jwt]')
    .replace(/\b(am_(?:us_|eu_)?[A-Za-z0-9]{16,}|vc[a-z]_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|ghs_\S{20,})/g, '[REDACTED:token]')
    .replace(/https?:\/\/[^\s"'<>\\]*(?:claim[-_]?(?:deployment|code|token)?[/?=]|[?&](?:code|token|otp|user_code|claim)=)[^\s"'<>\\]*/gi, m => {
      const h = m.match(/^https?:\/\/[^/]+/)[0]; return /poidh\.xyz/.test(h) ? m : `${h}/[REDACTED:claim-or-token-url]`; })
    .replace(/("?(?:claimUrl|claimCode|access_token|refresh_token|id_token|device_code|user_code|api_key|apiKey|otp|code_verifier|bypassToken|token)"?\s*[:=]\s*"?)(?!\[REDACTED)[^\s",}]{6,}/gi, '$1[REDACTED:field]')
    .replace(/[A-Za-z0-9._%+-]+@(?!example\.|latest)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.(?:com|to|io|net|org|dev|ai|app|co)\b/g, m => /^(git@github\.com|noreply@anthropic\.com|noreply@vercel\.com)$/i.test(m) ? m : '[REDACTED:email]')
    .replace(/\b(?:verification|security|one-time|login|sign-?up|otp)\b[^\n\d]{0,60}\b\d{6}\b/gi, m => m.replace(/\d{6}$/, '[REDACTED:code]'));
}
