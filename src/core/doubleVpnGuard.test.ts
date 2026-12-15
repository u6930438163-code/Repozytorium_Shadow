import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyDoubleVpnPatch, createInitialDoubleVpnPolicy, evaluateDoubleVpnGate, recordDoubleVpnBlockedAttempt } from './doubleVpnGuard.ts';
import { createInitialVmState } from './vmEngine.ts';
import { isDoubleVpnVerified, readVpnProof, installNetworkGuard } from '../../scripts/network-runtime.mjs';

test('initial VPN is disconnected; no synthetic peer IP or success', () => {
  const vpn = createInitialDoubleVpnPolicy();
  assert.equal(evaluateDoubleVpnGate(vpn).allowed, false);
  assert.equal(vpn.tunnelActive, false);
  assert.equal(vpn.killSwitchEngaged, true);
  assert.equal(vpn.hop1.endpoint, '');
  assert.equal(vpn.hop2.endpoint, '');
});
test('direct, single and forged connected flags cannot activate the VPN', () => {
  for (const patch of [{requestedMode:'direct'}, {requestedMode:'single-vpn'}, {hop1:{connected:true,endpoint:'unknown:51820'},hop2:{connected:true}}, {restoreDoubleVpn:true}] as const) {
    const result = applyDoubleVpnPatch(createInitialVmState(), patch);
    assert.ok(result.ok);
    assert.equal(result.blocked, true);
    assert.equal(result.state.doubleVpn.tunnelActive, false);
    assert.equal(result.state.doubleVpn.killSwitchEngaged, true);
  }
  const attempt = recordDoubleVpnBlockedAttempt(createInitialVmState(), 'test');
  assert.equal(attempt.state.doubleVpn.blockedAttemptsCount, 1);
});
test('runtime network guard blocks fetch before any DNS without proof', async (t) => {
  if (readVpnProof()) return t.skip('requires unmanaged runtime');
  assert.equal(isDoubleVpnVerified(), false);
  // Child process isolates global network guard from other unit tests.
  const { execFileSync } = await import('node:child_process');
  const code = "import {installNetworkGuard} from './scripts/network-runtime.mjs'; installNetworkGuard(); try { await fetch('https://example.invalid'); process.exit(1); } catch(e) { if(!String(e).includes('DOUBLE_VPN_REQUIRED')) process.exit(2); }";
  execFileSync(process.execPath, ['--input-type=module','-e',code], { cwd: process.cwd(), timeout: 5000 });
});
