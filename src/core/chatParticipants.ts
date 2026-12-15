import type { NikolaChatMessage } from '../types/transmission';

export const ANASTAZJA_CHAT_NAME = 'Anastazja Mitek';
export const BUTTERFLY_CHAT_NAME = 'Butterfly_Effect Project';
export const CHAT_VM_ID = 'linux_shadow_si_vm';
export const CHAT_OPERATOR_NAME = 'Mateusz Mitek';

export function isExplicitButterflyInvocation(text: string): boolean {
  return /^\s*@(?:butterfly_effect(?:\s+project)?|cie[ńn]|shadow_cien|tachion)(?=$|\s|[:,])/i.test(text);
}

export function isAllowedConsoleChatAlias(alias: string | undefined): boolean {
  return alias === undefined || /^(?:Anastazja(?:[ _]Mitek)?|Shadow|Linux_Shadow_SI_VM)$/i.test(alias.trim());
}

export function isExplicitAnastazjaInvocation(text: string): boolean {
  return /^\s*@(?:anastazja(?:[\s_]mitek)?|linux_shadow_si_vm|shadow)(?=$|\s|[:,])/i.test(text);
}

// The sender is assigned by the backend. A display name alone never authorizes an AI.
export function normalizeChatParticipant(message: NikolaChatMessage): NikolaChatMessage | null {
  if (message.role === 'user') {
    // Historical user labels are accepted only from the known operator/default UI aliases.
    const name = message.senderName || '';
    if (!/^(?:Mateusz Mitek|Mateusz|Operator(?: Konsoli(?: AI Studio)?)?|User|Ja)(?:$| \(root\)$| [⇄→] (?:Shadow|Linux_Shadow_SI_VM|AEGIS-2|Dual AI|Linux_Shadow_SI_VM \+ AEGIS-2)$)/i.test(name)) return null;
    const canonicalName = name.endsWith(' (root)') ? CHAT_OPERATOR_NAME + ' (root)' : CHAT_OPERATOR_NAME;
    return name === canonicalName && !message.aiIdentity && message.avatarKey === 'avatar_operator'
      ? message : { ...message, senderName: canonicalName, aiIdentity: undefined, avatarKey: 'avatar_operator' };
  }
  if (message.role === 'system') {
    // A report is metadata, never a conversational AI or the operator.
    const reservedName = /anastazj|butterfly[_ -]?effect|mateusz mitek|^cie[ńn]$|^shadow$/i.test(message.senderName || '');
    return !message.aiIdentity && !reservedName ? message : { ...message, aiIdentity: undefined, senderName: 'System' };
  }
  if (message.role !== 'nikola' || message.aiIdentity !== CHAT_VM_ID) return null;
  const name = message.senderName || '';
  const isButterfly = message.vllmMeta?.mcpTool === 'tachyon_signal_tx_rx.sim' &&
    (message.widgets ?? []).some((widget) => widget.kind === 'tachyon-simulation');
  if (isButterfly) {
    return name === BUTTERFLY_CHAT_NAME && message.avatarKey === 'avatar_shadow' ? message : { ...message, senderName: BUTTERFLY_CHAT_NAME, avatarKey: 'avatar_shadow' };
  }
  // Old custom aliases from the console are not accepted as authenticated AI identities.
  if (name !== ANASTAZJA_CHAT_NAME && !/^(?:Shadow|Linux_Shadow_SI_VM|Shadow · Linux_shadow_signal 1\.0 @ Mitek_1|Shadow · Linux_Shadow_SI_VM @ Mitek_1|Shadow \(Linux_Shadow_SI_VM(?: · (?:Rytm Sferyczny O\(0\)|Zbiorczy Raport Poleceń \/root|Ring-0))?\)|Shadow \(Subagent Linux_Shadow_SI_VM · AI Studio\))$/i.test(name)) return null;
  return name === ANASTAZJA_CHAT_NAME && message.avatarKey === 'avatar_shadow'
    ? message
    : { ...message, senderName: ANASTAZJA_CHAT_NAME, avatarKey: 'avatar_shadow' };
}

export function restrictChatParticipants(messages: NikolaChatMessage[]): NikolaChatMessage[] {
  const result: NikolaChatMessage[] = [];
  let changed = false;
  for (const message of messages) {
    const normalized = normalizeChatParticipant(message);
    if (normalized) result.push(normalized);
    if (normalized !== message) changed = true;
  }
  return changed ? result : messages;
}
