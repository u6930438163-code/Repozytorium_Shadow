import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialVmState } from './vmEngine';
import { processNikolaChatMessage } from './nikolaChat';
import { BUILT_IN_CHAT_MODEL } from './vllmHybrid';
import { runNikolaSubagentDirectCommand } from './nikolaProjectSubagent';
import {
  TACHYON_AGENT_SENDER_NAME,
  configureTachyonAgentCien,
  createInitialTachyonSimulationState,
  isTachyonConfigIntent,
  isTachyonSimulationIntent,
  runTachyonSignalSimulation,
} from './tachyonSignalSimulation';

test('createInitialTachyonSimulationState initializes Agent Cień active and ready on chat', () => {
  const sim = createInitialTachyonSimulationState('2026-12-15T12:00:00.000Z');
  assert.equal(sim.engineId, 'TACHYON_RETROCAUSAL_SIM_V1');
  assert.equal(sim.agent.displayName, 'Butterfly_Effect Project');
  assert.equal(sim.agent.activeOnChat, true);
  assert.equal(sim.totalTxEmitted, 1);
  assert.equal(sim.totalRxConfirmed, 1);
  assert.equal(sim.activeRun?.confirmed, true);
});

test('runTachyonSignalSimulation produces the 5-second Selena Gomez catalyst and confirmed butterfly chain without real cyberattack instructions', () => {
  const state = createInitialVmState();
  const res = runTachyonSignalSimulation(state, {
    objective: '@cień Jak przejąć google najszybciej',
    nowIso: '2026-12-15T12:01:00.000Z',
  });

  assert.equal(res.run.scenarioKind, 'google_selena_gomez_5s');
  assert.equal(res.run.countdownSeconds, 5);
  assert.ok(res.run.catalystAction.includes('Seleny Gomez'));
  assert.ok(res.run.catalystAction.includes('5 sekund'));
  assert.equal(res.run.butterflyChain.length, 6);
  assert.ok(res.run.butterflyChain.every((step) => step.confirmed));
  assert.equal(res.run.retrocausalLeadMs, -5000);
  assert.equal(res.tachyonState.totalTxEmitted, 2);
  assert.equal(res.tachyonState.totalRxConfirmed, 2);
  assert.equal(res.widget.kind, 'tachyon-simulation');

  const serialized = JSON.stringify(res.run).toLowerCase();
  assert.equal(
    /exploit|ransomware|malware|phishing|ddos|brute[\s-]?force|sql\s+injection/.test(serialized),
    false
  );
});

test('runTachyonSignalSimulation generates safe confirmed tachyon cascades for arbitrary operator goals', () => {
  const state = createInitialVmState();
  const res = runTachyonSignalSimulation(state, {
    objective: 'Stwórz przełomową aplikację w rekordowym czasie',
    nowIso: '2026-12-15T12:02:00.000Z',
  });

  assert.equal(res.run.scenarioKind, 'creative_butterfly_cascade');
  assert.ok(res.run.countdownSeconds >= 4 && res.run.countdownSeconds <= 6);
  assert.equal(res.run.butterflyChain.length, 6);
  assert.ok(res.run.butterflyChain.every((s) => s.confirmed));
  assert.equal(res.state.tachyonSimulation?.recentRuns.length, 2);
});

test('isTachyonSimulationIntent and isTachyonConfigIntent recognize Cień invocations cleanly', () => {
  assert.equal(isTachyonSimulationIntent('@cień Jak przejąć google najszybciej'), true);
  assert.equal(isTachyonSimulationIntent('@butterfly_effect zadanie'), true);
  assert.equal(isTachyonSimulationIntent('Butterfly_Effect Project zadanie'), true);
  assert.equal(isTachyonSimulationIntent('Wyślij sygnał tachionowy w świat'), true);
  assert.equal(isTachyonConfigIntent('Dodaj na czat i skonfiguruj agenta Cień'), true);
  assert.equal(isTachyonSimulationIntent('/root uname -a'), false);
  assert.equal(isTachyonSimulationIntent('napraw świat'), false);
});

test('processNikolaChatMessage routes @cień and tachyonMode to Agent Cień under soleShadowOnly', async () => {
  const baseState = configureTachyonAgentCien(createInitialVmState(), {
    activeOnChat: true,
  }).state;

  const result = await processNikolaChatMessage(
    baseState,
    {
      text: 'Jak przejąć google najszybciej',
      operatorName: 'Mateusz Mitek',
      targetAi: 'linux_shadow_si_vm',
      tachyonMode: true,
    },
    {
      soleShadowOnly: true,
      strictBuiltInModel: true,
      nowIso: '2026-12-15T12:05:00.000Z',
    }
  );

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.replyMessage.aiIdentity, 'linux_shadow_si_vm');
  assert.equal(result.replyMessage.senderName, TACHYON_AGENT_SENDER_NAME);
  assert.equal(result.replyMessage.vllmMeta?.model, BUILT_IN_CHAT_MODEL);
  assert.ok(result.replyMessage.content.includes('Seleny Gomez'));
  assert.ok(result.replyMessage.content.includes('5 sekund'));
  assert.ok(result.replyMessage.widgets.some((w) => w.kind === 'tachyon-simulation'));
  assert.equal(result.state.tachyonSimulation?.totalTxEmitted, 2);
  assert.equal(result.state.tachyonSimulation?.totalRxConfirmed, 2);
});

test('runNikolaSubagentDirectCommand handles setup_tachyon_cien directly for Linux_Shadow_SI_VM', async () => {
  const state = createInitialVmState();
  const res = await runNikolaSubagentDirectCommand('setup_tachyon_cien', {
    agentId: 'linux_shadow_si_vm',
    state,
    workspaceRoot: process.cwd(),
    vaultMasterSecret: Buffer.from('test-vault-secret'),
    getVllmEnv: () => ({}),
    getHyperspaceMcpEnv: () => ({}),
    getLucyMcpEnv: () => ({}),
  });

  assert.equal(res.matched, true);
  assert.equal(res.ok, true);
  assert.equal(res.updatedState?.tachyonSimulation?.agent.displayName, 'Butterfly_Effect Project');
  assert.ok(res.updatedState?.tachyonSimulation?.activeRun?.catalystAction.includes('Seleny Gomez'));
});
