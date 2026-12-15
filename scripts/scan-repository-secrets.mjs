// Scan tracked, text-like working-tree files; report names only, never secret values.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).split('\0').filter(Boolean);
const checks = [
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/],
  ['GitHub token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/],
  ['Google key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['OpenAI key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
];
const findings = [];
let checked = 0;
for (const file of tracked) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) continue;
  if (/(?:^|\/)(?:\.env(?:\..*)?|id_(?:rsa|ed25519)|[^/]+\.(?:pem|key|p12|pfx))$/i.test(file) && file !== '.env.example') {
    findings.push({ file, kind: 'sensitive file' }); continue;
  }
  if (stat.size > 5 * 1024 * 1024) continue;
  const data = fs.readFileSync(file);
  if (data.includes(0)) continue;
  checked++;
  for (const [kind, pattern] of checks) if (pattern.test(data.toString('utf8'))) findings.push({ file, kind });
}
console.log(JSON.stringify({ checked, findings }, null, 2));
if (findings.length) process.exitCode = 1;
