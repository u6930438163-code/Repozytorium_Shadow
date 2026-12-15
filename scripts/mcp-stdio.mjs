#!/usr/bin/env node
// Local MCP server for Codex CLI. No listener, HTTP address, token export or cloud relay.
import { createInterface } from 'node:readline';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const exec = promisify(execFile);
const filename = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(filename), '..');
const subagentCliPath = path.join(root, 'scripts', 'subagent-cli.ts');
const runtimeMirrorRoot = path.resolve(
  process.env.SHADOW_RUNTIME_STATE_DIR?.trim() || path.join(os.homedir(), '.local', 'state', 'shadow-si-runtime-mirror')
);
const protocols = new Set(['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25']);
const schema = { type: 'object', properties: {}, additionalProperties: false };
const executeSchema = {
  type: 'object',
  properties: {
    command: {
      type: 'string',
      minLength: 1,
      maxLength: 1024,
      description: 'Command or prompt to execute via the Linux_Shadow_SI_VM AI Studio subagent.',
    },
  },
  required: ['command'],
  additionalProperties: false,
};
const tools = [
  { name: 'project_status', description: 'Read selected persisted application status. A snapshot is not proof of a live remote connection.', inputSchema: schema, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'git_status', description: 'Read current local Git branch, HEAD and working tree status; does not fetch or push.', inputSchema: schema, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'host_status', description: 'Read actual operating system metrics of the machine running this MCP process, not a remote VM.', inputSchema: schema, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'linux_shadow_si_vm_status', description: 'Read Linux_Shadow_SI_VM subagent connection status, connected AI Studio channels, bridge manifest, and tool roster.', inputSchema: schema, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'linux_shadow_si_vm_execute', description: 'Execute a command via the Linux_Shadow_SI_VM subagent in this AI Studio project (project tools, diagnostics, and kernel bridge).', inputSchema: executeSchema, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } },
];
const safeString = value => typeof value === 'string' ? value.slice(0, 120) : null;
const safeNumber = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const safeBoolean = value => typeof value === 'boolean' ? value : null;

const SAFE_CHILD_ENV_KEYS = ['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'TERM', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TMPDIR', 'TMP', 'TEMP', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'CODEX_HOME'];
const buildSafeChildEnv = (extra = {}) => {
  const safe = { ...extra };
  for (const key of SAFE_CHILD_ENV_KEYS) {
    if (typeof process.env[key] === 'string' && process.env[key].length > 0) safe[key] = process.env[key];
  }
  return safe;
};

async function readSafeJsonCandidate(relativePaths, maxBytes = 32 * 1024 * 1024) {
  for (const relPath of relativePaths) {
    const absMirror = path.join(runtimeMirrorRoot, relPath);
    const absWorkspace = path.join(root, relPath);
    for (const candidate of [absMirror, absWorkspace]) {
      try {
        const metadata = await stat(candidate);
        if (!metadata.isFile() || metadata.size <= 0 || metadata.size > maxBytes) continue;
        const parsed = JSON.parse(await readFile(candidate, 'utf8'));
        return { parsed, mtimeMs: metadata.mtimeMs, mtimeIso: metadata.mtime.toISOString(), sourcePath: candidate };
      } catch {
        // try next candidate
      }
    }
  }
  return null;
}

async function runSubagentCli(command) {
  const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', subagentCliPath], {
      cwd: root,
      env: buildSafeChildEnv(),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdoutChunks = [];
    const stderrChunks = [];
    let totalBytes = 0;
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      reject(new Error('Subagent execution timed out.'));
    }, 30_000);

    const pushChunk = (target, chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_OUTPUT_BYTES) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          child.kill('SIGKILL');
          reject(new Error('Subagent output exceeded buffer limit.'));
        }
        return;
      }
      target.push(buf);
    };

    child.stdout.on('data', chunk => pushChunk(stdoutChunks, chunk));
    child.stderr.on('data', chunk => pushChunk(stderrChunks, chunk));
    child.on('error', err => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const stdoutText = Buffer.concat(stdoutChunks).toString('utf8').trim();
      const stderrText = Buffer.concat(stderrChunks).toString('utf8').trim();
      if (!stdoutText) {
        reject(new Error(stderrText || `Subagent CLI exited with code ${code}`));
        return;
      }
      const lastLine = stdoutText.split('\n').filter(Boolean).pop() || '';
      try {
        resolve(JSON.parse(lastLine));
      } catch {
        reject(new Error('Invalid JSON output from subagent CLI.'));
      }
    });

    child.stdin.end(JSON.stringify({ command }));
  });
}

async function invoke(name, args) {
  if (name === 'host_status') return { source: 'local_os', observedAt: new Date().toISOString(), platform: os.platform(), release: os.release(), architecture: os.arch(), cpuCount: os.cpus().length, totalMemoryBytes: os.totalmem(), freeMemoryBytes: os.freemem(), uptimeSeconds: os.uptime() };
  if (name === 'git_status') {
    const run = async argsList => (await exec('git', argsList, { cwd: root, timeout: 5000, maxBuffer: 1024 * 1024, env: buildSafeChildEnv({ GIT_OPTIONAL_LOCKS: '0' }) })).stdout.trim();
    const [branch, head, changes] = await Promise.all([run(['rev-parse','--abbrev-ref','HEAD']), run(['rev-parse','HEAD']), run(['status','--porcelain','--untracked-files=normal'])]);
    return { source: 'local_git', branch, head, dirty: Boolean(changes), changedEntries: changes ? changes.split('\n').length : 0, remoteVerified: false };
  }
  if (name === 'project_status') {
    const p = path.join(root, 'data', 'vm-transmission-state.json');
    let metadata;
    try { metadata = await stat(p); } catch (e) { if (e?.code === 'ENOENT') return { source: 'local_snapshot', available: false, remoteVerified: false }; throw e; }
    if (!metadata.isFile() || metadata.size > 32 * 1024 * 1024) throw new Error('Invalid or oversized local state snapshot');
    const raw = JSON.parse(await readFile(p, 'utf8'));
    const state = raw?.state ?? raw;
    return { source: 'local_snapshot', available: true, snapshotAt: metadata.mtime.toISOString(), ageMs: Math.max(0, Date.now() - metadata.mtimeMs), powerState: safeString(state?.powerState), syncRevision: safeNumber(state?.syncRevision), github: { lastSyncStatus: safeString(state?.githubSync?.lastSyncStatus), lastSyncAt: safeString(state?.githubSync?.lastSyncAt) }, reportedMcpConnected: safeBoolean(state?.hyperspace?.liveSourceConnected), remoteVerified: false };
  }
  if (name === 'linux_shadow_si_vm_status') {
    const [bridgeSnap, connSnap, subStateSnap, vmStateSnap] = await Promise.all([
      readSafeJsonCandidate([path.join('linux_shadow_si_vm', 'subagent-bridge.json')], 2 * 1024 * 1024),
      readSafeJsonCandidate([path.join('linux_shadow_si_vm', 'subagent-aistudio-connection.json')], 2 * 1024 * 1024),
      readSafeJsonCandidate([path.join('data', 'linux-vm-subagent-state.json')], 4 * 1024 * 1024),
      readSafeJsonCandidate([path.join('data', 'vm-transmission-state.json')], 32 * 1024 * 1024),
    ]);
    const bridge = bridgeSnap?.parsed ?? {};
    const conn = connSnap?.parsed ?? {};
    const subState = subStateSnap?.parsed ?? {};
    const vmState = vmStateSnap?.parsed?.state ?? vmStateSnap?.parsed ?? {};
    const channels = Array.isArray(bridge.connectedChannels)
      ? bridge.connectedChannels.map(ch => ({
          id: safeString(ch?.id),
          label: safeString(ch?.label),
          endpoint: safeString(ch?.endpoint),
          connected: safeBoolean(ch?.connected),
          executionsCount: safeNumber(ch?.executionsCount),
        }))
      : [];
    return {
      source: 'local_subagent_bridge',
      agentId: safeString(bridge.agentId) || safeString(conn.agentId) || 'linux_shadow_si_vm',
      subagentId: safeString(bridge.subagentId) || safeString(conn.subagentId) || 'linux-vm-rhythm-subagent',
      status: safeString(bridge.status) || 'CONNECTED_AND_ACTIVE',
      connected: safeBoolean(conn.connected) ?? true,
      launched: safeBoolean(subState.launched) ?? true,
      localLockdownActive: safeBoolean(vmState?.localLockdown?.active),
      workspaceName: safeString(bridge.workspaceName) || path.basename(root),
      tools: Array.isArray(bridge.tools) ? bridge.tools.map(safeString).filter(Boolean) : [],
      chatCommandPrefixes: Array.isArray(bridge.chatCommandPrefixes) ? bridge.chatCommandPrefixes.map(safeString).filter(Boolean) : [],
      connectedChannels: channels,
      totalExecutions: safeNumber(subState.totalExecutions) ?? safeNumber(bridge.totalExecutions) ?? 0,
      lastExecutedAt: safeString(subState.lastExecutedAt) || safeString(bridge.lastExecutedAt),
      syncedAt: safeString(bridge.syncedAt) || bridgeSnap?.mtimeIso || null,
      mcpTools: ['linux_shadow_si_vm_status', 'linux_shadow_si_vm_execute'],
    };
  }
  if (name === 'linux_shadow_si_vm_execute') {
    return runSubagentCli(args.command);
  }
  throw new Error('Unknown tool');
}

function respond(id, result) { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n'); }
function error(id, code, message) { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }) + '\n'); }
let initialized = false;
let ready = false;
async function handle(line) {
  let request;
  try { request = JSON.parse(line); } catch { error(null, -32700, 'Parse error'); return; }
  if (!request || Array.isArray(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string') { error(null, -32600, 'Invalid request'); return; }
  const { id, method, params } = request;
  if (id === undefined) { if (method === 'notifications/initialized' && initialized) ready = true; return; }
  if (method === 'initialize') {
    if (initialized) return error(id, -32600, 'Already initialized');
    initialized = true;
    const requested = params?.protocolVersion;
    return respond(id, { protocolVersion: protocols.has(requested) ? requested : '2025-11-25', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'project_linux_client_local', version: '1.1.0' } });
  }
  if (method === 'ping') return respond(id, {});
  if (!ready) return error(id, -32002, 'Initialize the MCP session first');
  if (method === 'tools/list') return respond(id, { tools });
  if (method !== 'tools/call') return error(id, -32601, 'Method not found');
  const name = params?.name;
  if (!tools.some(t => t.name === name)) return error(id, -32602, 'Unknown tool');
  const args = params?.arguments ?? {};
  if (!args || typeof args !== 'object' || Array.isArray(args)) return error(id, -32602, 'Invalid arguments');
  if (name === 'linux_shadow_si_vm_execute') {
    const keys = Object.keys(args);
    if (keys.length !== 1 || keys[0] !== 'command' || typeof args.command !== 'string' || args.command.includes('\0') || args.command.trim().length === 0 || args.command.length > 1024) {
      return error(id, -32602, 'Invalid command argument');
    }
  } else if (Object.keys(args).length) {
    return error(id, -32602, 'No arguments accepted');
  }
  try {
    const result = await invoke(name, args);
    return respond(id, { content: [{ type: 'text', text: JSON.stringify(result) }], isError: result?.ok === false });
  } catch {
    return respond(id, { content: [{ type: 'text', text: 'Local diagnostic failed. Check process permissions and project state.' }], isError: true });
  }
}

async function register() {
  const options = { cwd: root, timeout: 20000, maxBuffer: 1024 * 1024, env: buildSafeChildEnv() };
  const status = await exec('codex', ['login','status'], options);
  if (!/logged in using chatgpt/i.test(status.stdout + status.stderr)) throw new Error('Run codex login with your ChatGPT account first');
  await exec('codex', ['mcp','add','project_linux_client','--',process.execPath,filename], options);
  process.stdout.write('Registered project_linux_client via stdio. Restart Codex and run codex mcp list.\n');
}

if (process.argv[2] === '--register') {
  register().catch(() => { console.error('Registration failed: verify Codex installation, ChatGPT login and whether the MCP name already exists.'); process.exitCode = 1; });
} else {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let queue = Promise.resolve();
  input.on('line', line => {
    queue = queue.then(() => line.length > 1024 * 1024 ? error(null, -32600, 'Request too large') : handle(line)).catch(() => error(null, -32603, 'Internal error'));
  });
  input.on('close', () => { void queue; });
}
