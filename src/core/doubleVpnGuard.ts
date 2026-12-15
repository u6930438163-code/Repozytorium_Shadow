import type { DoubleVpnPatch, DoubleVpnPolicyState, VmTransmissionState } from '../types/transmission';

const UNVERIFIED = 'Kill Switch: brak zweryfikowanego podwójnego tunelu WireGuard na hoście. Ruch zewnętrzny zablokowany.';

export function createInitialDoubleVpnPolicy(nowIso = new Date().toISOString()): DoubleVpnPolicyState {
  return {
    enforceDoubleVpnOnly: true, requestedMode: 'double-vpn',
    hop1: { id: 'hop1', name: 'Hop 1 · wejście', protocol: 'WireGuard', endpoint: '', cipher: 'ChaCha20-Poly1305', connected: false, latencyMs: 0 },
    hop2: { id: 'hop2', name: 'Hop 2 · wyjście', protocol: 'WireGuard', endpoint: '', cipher: 'ChaCha20-Poly1305', connected: false, latencyMs: 0 },
    tunnelActive: false, killSwitchEngaged: true, blockReason: UNVERIFIED, blockedAttemptsCount: 0, lastVerifiedAt: nowIso,
  };
}

export function evaluateDoubleVpnGate(policy: DoubleVpnPolicyState): { allowed: boolean; reason: string | null } {
  if (policy.requestedMode !== 'double-vpn') return { allowed: false, reason: 'Dozwolone jest wyłącznie Double VPN.' };
  if (!policy.hop1.connected || !policy.hop2.connected || !policy.tunnelActive || policy.killSwitchEngaged) return { allowed: false, reason: UNVERIFIED };
  return { allowed: true, reason: null };
}

/** A configuration request cannot claim a live connection. Only server-side host telemetry may do that. */
export function applyDoubleVpnPatch(
  state: VmTransmissionState, patch: DoubleVpnPatch, nowIso = new Date().toISOString()
): { ok: true; state: VmTransmissionState; logMessage: string; blocked: boolean } | { ok: false; error: string } {
  if (patch.requestedMode && !['double-vpn', 'direct', 'single-vpn'].includes(patch.requestedMode)) {
    return { ok: false, error: 'Nieprawidłowy tryb VPN.' };
  }
  const rejected = patch.requestedMode === 'direct' || patch.requestedMode === 'single-vpn' ||
    Boolean(patch.hop1?.connected || patch.hop2?.connected || patch.hop1?.endpoint || patch.hop2?.endpoint);
  const old = state.doubleVpn;
  const blocked = {
    ...createInitialDoubleVpnPolicy(nowIso),
    blockedAttemptsCount: old.blockedAttemptsCount + Number(rejected),
    blockReason: rejected ? 'Odrzucono bezpośrednie IP, single VPN lub próbę deklaracji tunelu z UI. Konfiguracja wyłącznie na hoście.' : UNVERIFIED,
  };
  return { ok: true, blocked: true, logMessage: blocked.blockReason, state: { ...state, doubleVpn: blocked } };
}

export function recordDoubleVpnBlockedAttempt(state: VmTransmissionState, actionLabel: string, nowIso = new Date().toISOString()): { state: VmTransmissionState; reason: string } {
  const reason = UNVERIFIED;
  return { reason, state: {
    ...state,
    doubleVpn: { ...createInitialDoubleVpnPolicy(nowIso), blockedAttemptsCount: state.doubleVpn.blockedAttemptsCount + 1 },
    eventLog: [{ id: 'sec-' + Date.now().toString(36), ts: nowIso, level: 'error' as const, category: 'security' as const, message: 'Double VPN Kill Switch: ' + actionLabel + ' — ' + reason }, ...state.eventLog].slice(0, 100),
  } };
}
