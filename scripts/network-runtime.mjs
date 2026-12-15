// Server-only network enforcement. State received from the UI or disk is never proof.
import fs from 'node:fs';
import net from 'node:net';
import dgram from 'node:dgram';

const proofDir = '/run/shadow-double-vpn';
let paused = false;
let installed = false;

export function readVpnProof() {
  try {
    if (process.platform !== 'linux' || process.getuid?.() === 0) return null;
    const ns = fs.readlinkSync('/proc/self/ns/net');
    const status = fs.readFileSync('/proc/self/status', 'utf8');
    if (!/^CapEff:\s+0+$/m.test(status) || !/^NoNewPrivs:\s+1$/m.test(status)) return null;
    const dir = fs.lstatSync(proofDir);
    const file = fs.lstatSync(proofDir + '/status.json');
    if (!dir.isDirectory() || dir.uid !== 0 || (dir.mode & 0o022) ||
        !file.isFile() || file.uid !== 0 || (file.mode & 0o022) || file.size > 4096) return null;
    const proof = JSON.parse(fs.readFileSync(proofDir + '/status.json', 'utf8'));
    if (proof.namespace !== ns || !Number.isSafeInteger(proof.timestamp) ||
        Math.abs(Date.now() - proof.timestamp) > 16000 ||
        proof.policy !== 'shadow-nested-wireguard-v1') return null;
    return proof;
  } catch { return null; }
}

export function isKernelIsolationActive() { return Boolean(readVpnProof()); }
export function isDoubleVpnVerified() {
  const p = readVpnProof();
  return !paused && p?.hop1 === true && p?.hop2 === true && p?.firewall === true;
}
export function setNetworkPaused(value) { paused = Boolean(value); }
export function requireDoubleVpn() {
  if (!isDoubleVpnVerified()) throw new Error('DOUBLE_VPN_REQUIRED: brak zweryfikowanego podwójnego tunelu; połączenie odrzucone.');
}
export function installNetworkGuard() {
  if (installed) return;
  installed = true;
  // Defense-in-depth in managed runtimes without the Linux namespace. No direct outbound TCP/UDP.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    requireDoubleVpn();
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    const allowed = new Set(['https://api.github.com', 'https://api.openai.com', 'https://generativelanguage.googleapis.com']);
    for (const key of ['ORBITAL_VLLM_URL','ORBITAL_MCP_URL','LUCY01_VLLM_URL','LUCY01_MCP_URL','HYPERSPACE_MCP_URL']) {
      try { const u = new URL(process.env[key] || ''); if (u.protocol === 'https:' && !u.username && !u.password) allowed.add(u.origin); } catch {}
    }
    if (!allowed.has(url.origin) || url.username || url.password) throw new Error('DOUBLE_VPN_POLICY: niezatwierdzony endpoint HTTPS.');
    return realFetch(input, { ...init, redirect: 'error' });
  };
  const tcpConnect = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function (...args) { requireDoubleVpn(); return tcpConnect.apply(this, args); };
  for (const method of ['connect', 'send']) {
    const original = dgram.Socket.prototype[method];
    dgram.Socket.prototype[method] = function (...args) { requireDoubleVpn(); return original.apply(this, args); };
  }
}
