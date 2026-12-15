import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline';
import test from 'node:test';

const WORKSPACE_ROOT = path.resolve(process.cwd());
const MCP_STDIO_PATH = path.join(WORKSPACE_ROOT, 'scripts', 'mcp-stdio.mjs');

async function runMcpSession(
  requests: Array<Record<string, unknown>>,
  expectedResponsesCount: number
): Promise<Array<Record<string, unknown>>> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [MCP_STDIO_PATH], {
      cwd: WORKSPACE_ROOT,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const responses: Array<Record<string, unknown>> = [];
    const stderrChunks: string[] = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      reject(new Error(`MCP session timed out. Received ${responses.length}/${expectedResponsesCount}. Stderr: ${stderrChunks.join('')}`));
    }, 25_000);

    const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
    rl.on('line', (line) => {
      if (!line.trim()) return;
      responses.push(JSON.parse(line) as Record<string, unknown>);
      if (responses.length >= expectedResponsesCount && !settled) {
        settled = true;
        clearTimeout(timer);
        rl.close();
        child.stdin.end();
        child.kill('SIGTERM');
        resolve(responses);
      }
    });

    child.stderr.on('data', (chunk) => {
      stderrChunks.push(String(chunk));
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    for (const req of requests) {
      child.stdin.write(JSON.stringify(req) + '\n');
    }
  });
}

test('MCP stdio exposes Linux_shadow_si_vm status & execute tools and validates arguments', async () => {
  const responses = await runMcpSession(
    [
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-11-25', clientInfo: { name: 'test-client', version: '1.0.0' } },
      },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'linux_shadow_si_vm_status', arguments: {} },
      },
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'linux_shadow_si_vm_execute', arguments: { command: 'host_info' } },
      },
      {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: { name: 'linux_shadow_si_vm_execute', arguments: { command: '   ' } },
      },
      {
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: { name: 'linux_shadow_si_vm_execute', arguments: { command: 'host_info', extra: true } },
      },
    ],
    6
  );

  const byId = new Map<number, Record<string, unknown>>();
  for (const r of responses) {
    if (typeof r.id === 'number') byId.set(r.id, r);
  }

  const initRes = byId.get(1)?.result as { serverInfo?: { name?: string } };
  assert.equal(initRes?.serverInfo?.name, 'project_linux_client_local');

  const listRes = byId.get(2)?.result as { tools?: Array<{ name: string }> };
  const toolNames = (listRes?.tools ?? []).map((t) => t.name);
  assert.ok(toolNames.includes('linux_shadow_si_vm_status'));
  assert.ok(toolNames.includes('linux_shadow_si_vm_execute'));
  assert.ok(toolNames.includes('host_status'));

  const statusCall = byId.get(3)?.result as { isError?: boolean; content?: Array<{ text: string }> };
  assert.equal(statusCall?.isError, false);
  const statusPayload = JSON.parse(statusCall?.content?.[0]?.text ?? '{}') as {
    agentId?: string;
    subagentId?: string;
    connected?: boolean;
    mcpTools?: string[];
  };
  assert.equal(statusPayload.agentId, 'linux_shadow_si_vm');
  assert.equal(statusPayload.subagentId, 'linux-vm-rhythm-subagent');
  assert.equal(statusPayload.connected, true);
  assert.deepEqual(statusPayload.mcpTools, ['linux_shadow_si_vm_status', 'linux_shadow_si_vm_execute']);

  const execCall = byId.get(4)?.result as { isError?: boolean; content?: Array<{ text: string }> };
  assert.equal(execCall?.isError, false);
  const execPayload = JSON.parse(execCall?.content?.[0]?.text ?? '{}') as {
    ok?: boolean;
    agentId?: string;
    channel?: string;
    output?: string;
  };
  assert.equal(execPayload.ok, true);
  assert.equal(execPayload.agentId, 'linux_shadow_si_vm');
  assert.equal(execPayload.channel, 'mcp_stdio');
  assert.ok((execPayload.output ?? '').length > 10);

  const invalidEmpty = byId.get(5)?.error as { code?: number };
  assert.equal(invalidEmpty?.code, -32602);

  const invalidExtra = byId.get(6)?.error as { code?: number };
  assert.equal(invalidExtra?.code, -32602);
});
