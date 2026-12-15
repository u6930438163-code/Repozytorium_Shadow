import { installNetworkGuard } from './network-runtime.mjs';
installNetworkGuard();
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  resolveSubagentIntentFallback,
  runNikolaSubagentDirectCommand,
  type SubagentToolContext,
} from '../src/core/nikolaProjectSubagent.ts';
import { executeUniversalShadowKernelCommand } from '../src/core/shadowKernelOmega.ts';
import { createInitialVmState } from '../src/core/vmEngine.ts';
import type { VmTransmissionState } from '../src/types/transmission.ts';

const MAX_STDIN_BYTES = 64 * 1024;
const MAX_STATE_BYTES = 32 * 1024 * 1024;
const MAX_COMMAND_LEN = 1024;

const filename = fileURLToPath(import.meta.url);
const WORKSPACE_ROOT = path.resolve(path.dirname(filename), '..');

function resolveStateFileCandidates(): string[] {
  const candidates: string[] = [];
  const customRuntimeDir = process.env.SHADOW_RUNTIME_STATE_DIR?.trim();
  if (customRuntimeDir) {
    candidates.push(path.join(path.resolve(customRuntimeDir), 'data', 'vm-transmission-state.json'));
  }
  candidates.push(
    path.join(os.tmpdir(), 'shadow-si-runtime-mirror', 'data', 'vm-transmission-state.json')
  );
  candidates.push(path.join(WORKSPACE_ROOT, 'data', 'vm-transmission-state.json'));
  return candidates;
}

function loadReadOnlyVmState(): VmTransmissionState {
  const fallback = createInitialVmState();
  for (const candidate of resolveStateFileCandidates()) {
    try {
      const stat = fs.statSync(candidate);
      if (!stat.isFile() || stat.size <= 0 || stat.size > MAX_STATE_BYTES) continue;
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8')) as {
        state?: VmTransmissionState;
      } & Partial<VmTransmissionState>;
      const maybeState = parsed?.state ?? parsed;
      if (
        maybeState &&
        typeof maybeState === 'object' &&
        typeof maybeState.schemaVersion === 'number' &&
        maybeState.endpoint &&
        maybeState.metrics
      ) {
        return {
          ...fallback,
          ...maybeState,
        };
      }
    } catch {
      // try next candidate
    }
  }
  return fallback;
}

async function readBoundedStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    process.stdin.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_STDIN_BYTES) {
        fail(new Error('Input payload exceeds maximum size.'));
        process.stdin.destroy();
        return;
      }
      chunks.push(buf);
    });

    process.stdin.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    process.stdin.on('error', (err) => fail(err));
  });
}

async function main(): Promise<void> {
  const rawInput = await readBoundedStdin();
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawInput);
  } catch {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Invalid JSON payload.' }) + '\n');
    process.exitCode = 1;
    return;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Expected JSON object payload.' }) + '\n');
    process.exitCode = 1;
    return;
  }

  const rawCommand = (parsed as { command?: unknown }).command;
  if (typeof rawCommand !== 'string') {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Command must be a string.' }) + '\n');
    process.exitCode = 1;
    return;
  }
  if (rawCommand.includes('\0')) {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Command contains invalid null bytes.' }) + '\n');
    process.exitCode = 1;
    return;
  }

  const command = rawCommand.trim();
  if (!command || command.length > MAX_COMMAND_LEN) {
    process.stdout.write(
      JSON.stringify({
        ok: false,
        error: `Command must be between 1 and ${MAX_COMMAND_LEN} characters.`,
      }) + '\n'
    );
    process.exitCode = 1;
    return;
  }

  const state = loadReadOnlyVmState();
  const toolCtx: SubagentToolContext = {
    workspaceRoot: WORKSPACE_ROOT,
    state,
    agentId: 'linux_shadow_si_vm',
    vaultMasterSecret: undefined,
    getVllmEnv: () => ({}),
    getHyperspaceMcpEnv: () => ({}),
    getLucyMcpEnv: () => ({}),
  };

  const direct = await runNikolaSubagentDirectCommand(command, toolCtx);
  if (direct.matched) {
    process.stdout.write(
      JSON.stringify({
        ok: direct.ok,
        agentId: 'linux_shadow_si_vm',
        subagentId: 'linux-vm-rhythm-subagent',
        channel: 'mcp_stdio',
        mode: 'direct-tool',
        command,
        latencyMs: direct.latencyMs,
        toolCalls: direct.toolCalls,
        output: direct.text,
      }) + '\n'
    );
    return;
  }

  const fallback = await resolveSubagentIntentFallback(command, toolCtx);
  if (fallback.matched) {
    process.stdout.write(
      JSON.stringify({
        ok: fallback.ok,
        agentId: 'linux_shadow_si_vm',
        subagentId: 'linux-vm-rhythm-subagent',
        channel: 'mcp_stdio',
        mode: 'direct-tool',
        command,
        latencyMs: fallback.latencyMs,
        toolCalls: fallback.toolCalls,
        output: fallback.text,
      }) + '\n'
    );
    return;
  }

  const nowIso = new Date().toISOString();
  const kernelResult = await executeUniversalShadowKernelCommand(command, state, {
    workspaceRoot: WORKSPACE_ROOT,
    nowIso,
  });
  const outputText =
    kernelResult.lines.map((line) => line.text).join('\n').trim() ||
    kernelResult.summary ||
    `Executed "${command}" (exit ${kernelResult.exitCode}).`;

  process.stdout.write(
    JSON.stringify({
      ok: kernelResult.ok,
      agentId: 'linux_shadow_si_vm',
      subagentId: 'linux-vm-rhythm-subagent',
      channel: 'mcp_stdio',
      mode: kernelResult.layer === 'A97_OMEGA_SEMANTIC_EXEC' ? 'ai-agent' : 'direct-tool',
      command,
      latencyMs: kernelResult.durationMs,
      toolCalls: [
        {
          id: `mcp-kernel-${Date.now().toString(36)}`,
          toolName: `shadow_kernel.${kernelResult.layer.toLowerCase()}`,
          argsSummary: `command="${command.slice(0, 72)}"`,
          status: kernelResult.ok ? 'ok' : 'error',
          durationMs: kernelResult.durationMs,
          outputPreview: kernelResult.summary.slice(0, 140),
        },
      ],
      output: outputText,
    }) + '\n'
  );
}

main().catch(() => {
  process.stdout.write(JSON.stringify({ ok: false, error: 'Subagent CLI execution failed.' }) + '\n');
  process.exitCode = 1;
});
