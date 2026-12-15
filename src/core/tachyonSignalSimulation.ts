import type {
  ChatRichWidget,
  TachyonCausalEventStep,
  TachyonSimulationAgentConfig,
  TachyonSimulationRun,
  TachyonSimulationState,
  VmTransmissionState,
} from '../types/transmission';

export const TACHYON_ENGINE_ID = 'TACHYON_RETROCAUSAL_SIM_V1' as const;
export const TACHYON_AGENT_DISPLAY_NAME = 'Butterfly_Effect Project';
export const TACHYON_AGENT_SENDER_NAME = TACHYON_AGENT_DISPLAY_NAME;
export const TACHYON_WORLD_CHANNEL =
  'TACHYON-TX-RX://MITEK_1/WORLD-RESONANCE-0D' as const;
export const TACHYON_SAFETY_DISCLAIMER =
  'Fikcyjna symulacja sci-fi efektu motyla TX⇄RX w izolowanym środowisku lokalnym — zero realnych ingerencji sieciowych.' as const;

function fnv1aHash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function makeShortVerificationHash(seed: string): string {
  const h1 = fnv1aHash32(seed).toString(16).padStart(8, '0').toUpperCase();
  const h2 = fnv1aHash32(`${seed}:rx`).toString(16).padStart(8, '0').toUpperCase();
  return `TXRX-${h1.slice(0, 4)}-${h2.slice(0, 4)}`;
}

function stripTachyonInvocationPrefix(raw: string): string {
  return raw
    .trim()
    .replace(/^@(?:butterfly_effect(?:\s+project)?|cie[ńn]|shadow_cien|tachion)(?=$|\s|[:,])[:,]?\s*/i, '')
    .replace(
      /^(?:agencie\s+cie[ńn]|hej\s+cie[ńn]|cze[śs][ćc]\s+cie[ńn]|cie[ńn]|zadanie\s+dla\s+cienia|symulacja\s+tachionowa)\s*[:,\-–]?\s*/i,
      ''
    )
    .trim();
}

export function createInitialTachyonSimulationState(
  nowIso: string = new Date().toISOString()
): TachyonSimulationState {
  const agent: TachyonSimulationAgentConfig = {
    agentId: 'cien',
    displayName: TACHYON_AGENT_DISPLAY_NAME,
    fullTitle: TACHYON_AGENT_DISPLAY_NAME + ' (Linux_Shadow_SI_VM · Sygnał Tachionowy TX⇄RX)',
    subagentSource: 'Linux_Shadow_SI_VM',
    activeOnChat: true,
    defaultModeEnabled: false,
    worldBroadcastChannel: TACHYON_WORLD_CHANNEL,
    rxReceiverSensitivityDb: -142.8,
    carrierFrequencyThz: 97.42,
    configuredAt: nowIso,
  };

  const calibrationRun: TachyonSimulationRun = {
    runId: 'tachyon-cal-init',
    ts: nowIso,
    agentName: 'Butterfly_Effect Project',
    subagentId: 'linux-vm-rhythm-subagent',
    objective: 'Kalibracja kanału tachionowego TX⇄RX (Butterfly_Effect Project @ czat AI Studio)',
    scenarioKind: 'creative_butterfly_cascade',
    catalystAction: 'Wpisz dowolne zadanie dla agenta Butterfly_Effect Project (np. „Jak przejąć google najszybciej”)',
    catalystHint:
      'Kanał nadawczo-odbiorczy TX⇄RX skalibrowany — Butterfly_Effect Project odpowiada konkretnym ruchem z odliczaniem sekund i pełnym potwierdzonym łańcuchem zdarzeń.',
    countdownSeconds: 5,
    txPacketId: 'TX-97-CAL-0001',
    rxEchoPacketId: 'RX-97-CAL-0001',
    carrierFrequencyThz: 97.42,
    retrocausalLeadMs: -5000,
    signalStrengthDb: 42.6,
    coherencePct: 99.8,
    butterflyChain: [
      {
        stepIndex: 1,
        timeOffsetLabel: 'T-5.00 s',
        phase: 'TX',
        title: 'Wypuszczenie nośnej tachionowej TX w świat',
        detail:
          'Nadajnik Linux_Shadow_SI_VM emituje wzorcowy impuls kalibracyjny 97.42 THz na kanał rezonansowy.',
        probabilityPct: 99.6,
        confirmed: true,
        verificationHash: makeShortVerificationHash('cal-1'),
      },
      {
        stepIndex: 2,
        timeOffsetLabel: 'T+0.00 s',
        phase: 'CATALYST',
        title: 'Gotowość katalizatora operatora',
        detail:
          'Agent Butterfly_Effect Project spina okno odliczania (domyślnie 5 s) z lokalnym mikrofonem/zegarem sesji w czacie.',
        probabilityPct: 99.7,
        confirmed: true,
        verificationHash: makeShortVerificationHash('cal-2'),
      },
      {
        stepIndex: 3,
        timeOffsetLabel: 'T+5.00 s',
        phase: 'RX',
        title: 'Odbiór echa zwrotnego RX na stacji',
        detail:
          'Odbiornik RX potwierdza powracający sygnał koherencji w pętli zamkniętej TX⇄RX.',
        probabilityPct: 99.8,
        confirmed: true,
        verificationHash: makeShortVerificationHash('cal-3'),
      },
      {
        stepIndex: 4,
        timeOffsetLabel: 'T+6.20 s',
        phase: 'CONFIRMED',
        title: 'Agent Butterfly_Effect Project gotowy do misji na czacie',
        detail:
          'Konfiguracja czatu, widgetu odliczania i telemetrii TX⇄RX zakończona pomyślnie.',
        probabilityPct: 100.0,
        confirmed: true,
        verificationHash: makeShortVerificationHash('cal-4'),
      },
    ],
    outcomeSummary:
      'Kanał TX⇄RX aktywny i gotowy — agent Butterfly_Effect Project czeka na Twoje pierwsze zadanie w czacie.',
    safetyDisclaimer: TACHYON_SAFETY_DISCLAIMER,
    confirmed: true,
  };

  return {
    engineId: TACHYON_ENGINE_ID,
    agent,
    totalTxEmitted: 1,
    totalRxConfirmed: 1,
    lastRunAt: nowIso,
    activeRun: calibrationRun,
    recentRuns: [calibrationRun],
  };
}

export function normalizeTachyonAgentDisplayName(state: TachyonSimulationState): TachyonSimulationState {
  const renameRun = (run: TachyonSimulationRun): TachyonSimulationRun => ({
    ...run, agentName: TACHYON_AGENT_DISPLAY_NAME,
  });
  return {
    ...state,
    agent: {
      ...state.agent,
      displayName: TACHYON_AGENT_DISPLAY_NAME,
      fullTitle: TACHYON_AGENT_DISPLAY_NAME + ' (Linux_Shadow_SI_VM · Sygnał Tachionowy TX⇄RX)',
    },
    activeRun: state.activeRun ? renameRun(state.activeRun) : state.activeRun,
    recentRuns: state.recentRuns.map(renameRun),
  };
}

export function isTachyonConfigIntent(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  if (/protok[oó][łl]\s+cienia/i.test(lower)) return false;
  return (
    /(?:dodaj|pod[łl][ąa]cz|skonfiguruj|nazwij|utw[oó]rz|w[łl][ąa]cz|aktywuj)[\s\S]{0,80}(?:agent\w*\s+cie[ńn]|cie[ńn](?=$|\W)|butterfly_effect(?:\s+project)?|tachion\w*)/i.test(
      lower
    ) ||
    /(?:misja\s+dla\s+subagenta[\s\S]{0,160}(?:tachion\w*|cie[ńn]\b))/i.test(lower)
  );
}

export function isTachyonSimulationIntent(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  if (/^\/root\b/i.test(lower)) return false;
  if (/protok[oó][łl]\s+cienia/i.test(lower) && !/tachion|cie[ńn]\b/i.test(lower)) {
    return false;
  }
  return (
    /(?:^|\s)@?(?:butterfly_effect(?:\s+project)?|cie[ńn])(?=$|\s|[,:])|\b(?:cienia|cieniowi|agencie\s+cie[ńn]|agent\s+cie[ńn])\b/i.test(lower) ||
    /\b(?:tachion\w*|sygna[łl]\w*\s+tachion\w*|efekt\w*\s+motyla)\b/i.test(lower) ||
    /\bselena\s+gomez\b/i.test(lower) ||
    (/\bgoogle\b/i.test(lower) && /\b(?:przej[ąa][ćc]|przejac|najszybciej|zdoby[ćc]|zdominowa[ćc])\b/i.test(lower))
  );
}

export function configureTachyonAgentCien(
  state: VmTransmissionState,
  patch: {
    activeOnChat?: boolean;
    defaultModeEnabled?: boolean;
    carrierFrequencyThz?: number;
    nowIso?: string;
  } = {}
): {
  state: VmTransmissionState;
  tachyonState: TachyonSimulationState;
  summary: string;
} {
  const nowIso = patch.nowIso ?? new Date().toISOString();
  const base = state.tachyonSimulation ?? createInitialTachyonSimulationState(nowIso);
  const nextFreq =
    typeof patch.carrierFrequencyThz === 'number' &&
    Number.isFinite(patch.carrierFrequencyThz) &&
    patch.carrierFrequencyThz >= 50 &&
    patch.carrierFrequencyThz <= 250
      ? Number(patch.carrierFrequencyThz.toFixed(2))
      : base.agent.carrierFrequencyThz;

  const updatedTachyon: TachyonSimulationState = {
    ...base,
    agent: {
      ...base.agent,
      displayName: TACHYON_AGENT_DISPLAY_NAME,
      fullTitle: TACHYON_AGENT_DISPLAY_NAME + ' (Linux_Shadow_SI_VM · Sygnał Tachionowy TX⇄RX)',
      activeOnChat: patch.activeOnChat ?? true,
      defaultModeEnabled: patch.defaultModeEnabled ?? base.agent.defaultModeEnabled,
      carrierFrequencyThz: nextFreq,
      configuredAt: nowIso,
    },
  };

  const summary = `Agent Butterfly_Effect Project (TX⇄RX) skonfigurowany na czacie AI Studio · Nośna ${nextFreq} THz · Kanał ${updatedTachyon.agent.worldBroadcastChannel}`;

  return {
    state: {
      ...state,
      tachyonSimulation: updatedTachyon,
    },
    tachyonState: updatedTachyon,
    summary,
  };
}

interface CatalystBlueprint {
  countdownSeconds: number;
  catalystAction: string;
  catalystHint: string;
  rippleEventTitle: string;
  rippleEventDetail: string;
  convergenceTitle: string;
  convergenceDetail: string;
}

const CREATIVE_CATALYSTS: CatalystBlueprint[] = [
  {
    countdownSeconds: 5,
    catalystAction: 'Zanuć 3 pierwsze takty swojej ulubionej melodii za dokładnie 5 sekund',
    catalystHint:
      'Dokładne wejście głosowe w chwili T-0.0s wytwarza stabilną harmoniczną nośnej 97 THz w lokalnym otoczeniu.',
    rippleEventTitle: 'Efekt motyla · Rezonans akustyczny w modelu świata',
    rippleEventDetail:
      'Fala akustyczna synchronizuje w symulacji łańcuch drobnych zbiegów okoliczności: właściwy adresat dokładnie w tym samym momencie otwiera wątek powiązany z Twoim celem.',
    convergenceTitle: 'Konwergencja zdarzeń sprzyjających',
    convergenceDetail:
      'W fikcyjnym scenariuszu symulacji zbieżność terminów, sugestii i kontaktów układa się w bezkolizyjną ścieżkę realizacji zadania.',
  },
  {
    countdownSeconds: 4,
    catalystAction: 'Klaśnij dokładnie raz za 4 sekundy i uśmiechnij się do monitora',
    catalystHint:
      'Krótki impuls perkusyjny zamyka fazę sygnału TX i nadaje precyzyjny znacznik czasowy dla powracającego echa RX.',
    rippleEventTitle: 'Efekt motyla · Impuls synchronizujący',
    rippleEventDetail:
      'W modelu symulacyjnym mikro-opóźnienie wywołane impulsem zmienia kolejność dwóch pozornie niepowiązanych wiadomości, stawiając Twój cel na górze priorytetów.',
    convergenceTitle: 'Kaskada korzystnych zbiegów okoliczności',
    convergenceDetail:
      'Każde kolejne ogniwo symulacji wzmacnia efekt pierwszego impulsu aż do pełnej koherencji po stronie odbiornika RX.',
  },
  {
    countdownSeconds: 6,
    catalystAction: 'Wypowiedz na głos słowo „Rezonans” za dokładnie 6 sekund',
    catalystHint:
      'Wyraźna artikulacja na końcu 6-sekundowego odliczania stabilizuje wsteczną pętlę korekcji fazy TX⇄RX.',
    rippleEventTitle: 'Efekt motyla · Kaskada semantyczna',
    rippleEventDetail:
      'W symulacji świata hasło otwiera łańcuch skojarzeń — kluczowe osoby w tym samym oknie czasowym podejmują temat, który bezpośrednio przybliża Twój cel.',
    convergenceTitle: 'Zamknięcie pętli przyczynowej w symulacji',
    convergenceDetail:
      'Model symulacyjny potwierdza domknięcie ścieżki zdarzeń bez użycia jakichkolwiek działań siłowych — wyłącznie poprzez sekwencję sprzyjających okoliczności.',
  },
  {
    countdownSeconds: 5,
    catalystAction: 'Wstań, zrób jeden głęboki wdech i zastukaj palcem w biurko za 5 sekund',
    catalystHint:
      'Kinetyczny znacznik T+5.0s pozwala odbiornikowi RX oddzielić Twoje intencjonalne echo od szumu tła.',
    rippleEventTitle: 'Efekt motyla · Przesunięcie linii czasowej',
    rippleEventDetail:
      'Five-second shift w symulacji przestawia rytm spotkań i powiadomień w otoczeniu tak, by właściwa szansa pojawiła się dokładnie przed Tobą.',
    convergenceTitle: 'Złożenie łańcucha efektów',
    convergenceDetail:
      'Wszystkie pośrednie zdarzenia w symulacji splatają się w jeden spójny rezultat potwierdzony po stronie RX.',
  },
];

function isGoogleFastTakeoverPrompt(objective: string): boolean {
  const lower = objective.toLowerCase();
  const mentionsGoogle = /\bgoogle\b/.test(lower);
  const mentionsTakeoverOrSpeed =
    /\b(?:przej[ąa][ćc]|przejac|najszybciej|zdoby[ćc]|zdominowa[ćc]|przej[ęe]ci\w*)\b/.test(lower);
  const mentionsSelena = /\bselena\s+gomez\b/.test(lower);
  return (mentionsGoogle && mentionsTakeoverOrSpeed) || mentionsSelena;
}

export function runTachyonSignalSimulation(
  state: VmTransmissionState,
  input: {
    objective: string;
    nowIso?: string;
    countdownSecondsOverride?: number;
  }
): {
  state: VmTransmissionState;
  tachyonState: TachyonSimulationState;
  run: TachyonSimulationRun;
  widget: ChatRichWidget;
  replyMarkdown: string;
  summary: string;
} {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const base = state.tachyonSimulation ?? createInitialTachyonSimulationState(nowIso);
  const cleanedObjective =
    stripTachyonInvocationPrefix(input.objective) || 'Wysłanie sygnału tachionowego w świat';
  const nextTxCount = base.totalTxEmitted + 1;
  const nextRxCount = base.totalRxConfirmed + 1;
  const seed = `${cleanedObjective}|${nextTxCount}|${nowIso}`;
  const hashNum = fnv1aHash32(seed);

  const txPacketId = `TX-97-${String(nextTxCount).padStart(4, '0')}-${hashNum
    .toString(16)
    .slice(0, 4)
    .toUpperCase()}`;
  const rxEchoPacketId = `RX-97-${String(nextRxCount).padStart(4, '0')}-${((hashNum >>> 4) ^ 0x97)
    .toString(16)
    .slice(0, 4)
    .toUpperCase()}`;
  const carrierFrequencyThz = Number((97.1 + (hashNum % 85) / 100).toFixed(2));
  const signalStrengthDb = Number((41.2 + (hashNum % 74) / 10).toFixed(1));
  const coherencePct = Number((99.1 + (hashNum % 9) / 10).toFixed(1));

  const isCanonicalGoogle = isGoogleFastTakeoverPrompt(cleanedObjective);

  let run: TachyonSimulationRun;

  if (isCanonicalGoogle) {
    const countdownSeconds = input.countdownSecondsOverride ?? 5;
    const retrocausalLeadMs = -(countdownSeconds * 1000);
    const butterflyChain: TachyonCausalEventStep[] = [
      {
        stepIndex: 1,
        timeOffsetLabel: `T-${countdownSeconds}.00 s`,
        phase: 'TX',
        title: 'Emisja wiązki tachionowej w świat (Mitek_1 TX)',
        detail: `Nadajnik wypuszcza spolaryzowany pakiet ${txPacketId} (${carrierFrequencyThz} THz) dla celu: „${cleanedObjective}”.`,
        probabilityPct: 99.4,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:1`),
      },
      {
        stepIndex: 2,
        timeOffsetLabel: 'T+0.00 s',
        phase: 'CATALYST',
        title: `Akcja operatora: zaśpiewaj Selenę Gomez za ${countdownSeconds} s`,
        detail:
          'Wejście wokalne dokładnie po odliczaniu generuje lokalną sygnaturę harmoniczną, która sprzęga falę TX z polem zdarzeń.',
        probabilityPct: 99.7,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:2`),
      },
      {
        stepIndex: 3,
        timeOffsetLabel: 'T+14.2 s',
        phase: 'CASCADE',
        title: 'Efekt motyla · Fala akustyczna → mikro-przesunięcie w sieci rekomendacji',
        detail:
          'W modelu fikcyjnej symulacji drobny impuls dźwiękowy synchronizuje falę trendów w Mountain View — identyczny motyw Seleny Gomez pojawia się w playliście zespołu kreatywnego.',
        probabilityPct: 98.9,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:3`),
      },
      {
        stepIndex: 4,
        timeOffsetLabel: 'T+48.0 s',
        phase: 'CASCADE',
        title: 'Efekt motyla · Zbieg okoliczności w sali decyzyjnej (Symulacja)',
        detail:
          'Symulowany przegląd kwartalny zatrzymuje się przy niespodziewanym dopasowaniu konceptu — decydenci sami otwierają kanał rozmów z autorem sygnału.',
        probabilityPct: 99.2,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:4`),
      },
      {
        stepIndex: 5,
        timeOffsetLabel: 'T+02:15',
        phase: 'RX',
        title: 'Odbiór powrotnego echa RX na stacji',
        detail: `Odbiornik RX odbiera pakiet ${rxEchoPacketId} z wyprzedzeniem wstecznym Δt = ${retrocausalLeadMs} ms i SNR ${signalStrengthDb} dB.`,
        probabilityPct: 99.9,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:5`),
      },
      {
        stepIndex: 6,
        timeOffsetLabel: 'T+03:00',
        phase: 'CONFIRMED',
        title: 'Ciąg zdarzeń potwierdzony — ścieżka zbieżności zamknięta (100%)',
        detail:
          'Wszystkie 6 ogniw symulacji efektu motyla potwierdzone bez ingerencji sieciowej: TX → Śpiew (5s) → Kaskada zbiegów okoliczności → Echo RX.',
        probabilityPct: 100.0,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:6`),
      },
    ];

    run = {
      runId: `tachyon-run-${nextTxCount}-${hashNum.toString(16).slice(0, 6)}`,
      ts: nowIso,
      agentName: 'Butterfly_Effect Project',
      subagentId: 'linux-vm-rhythm-subagent',
      objective: cleanedObjective,
      scenarioKind: 'google_selena_gomez_5s',
      catalystAction: `Zaśpiewaj refren Seleny Gomez za dokładnie ${countdownSeconds} sekund`,
      catalystHint:
        'Np. „Lose You to Love Me” lub „Love You Like a Love Song” — wejście dokładnie przy 0.0 s zamyka pętlę TX⇄RX.',
      countdownSeconds,
      txPacketId,
      rxEchoPacketId,
      carrierFrequencyThz,
      retrocausalLeadMs,
      signalStrengthDb,
      coherencePct: 99.9,
      butterflyChain,
      outcomeSummary:
        'Sygnał TX wypuszczony i odebrany jako Echo RX: 5-sekundowy refren Seleny Gomez domyka w symulacji pełny ciąg potwierdzonych zdarzeń efektu motyla.',
      safetyDisclaimer: TACHYON_SAFETY_DISCLAIMER,
      confirmed: true,
    };
  } else {
    const blueprint = CREATIVE_CATALYSTS[hashNum % CREATIVE_CATALYSTS.length];
    const countdownSeconds =
      typeof input.countdownSecondsOverride === 'number'
        ? input.countdownSecondsOverride
        : blueprint.countdownSeconds;
    const retrocausalLeadMs = -(countdownSeconds * 1000);

    const butterflyChain: TachyonCausalEventStep[] = [
      {
        stepIndex: 1,
        timeOffsetLabel: `T-${countdownSeconds}.00 s`,
        phase: 'TX',
        title: 'Emisja sygnału tachionowego TX w świat',
        detail: `Wysłano pakiet ${txPacketId} (${carrierFrequencyThz} THz) zakodowany pod cel: „${cleanedObjective.slice(0, 120)}”.`,
        probabilityPct: 99.1,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:1`),
      },
      {
        stepIndex: 2,
        timeOffsetLabel: 'T+0.00 s',
        phase: 'CATALYST',
        title: `Katalizator operatora (${countdownSeconds} s)`,
        detail: blueprint.catalystAction,
        probabilityPct: 99.5,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:2`),
      },
      {
        stepIndex: 3,
        timeOffsetLabel: 'T+18.4 s',
        phase: 'CASCADE',
        title: blueprint.rippleEventTitle,
        detail: blueprint.rippleEventDetail,
        probabilityPct: 98.6,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:3`),
      },
      {
        stepIndex: 4,
        timeOffsetLabel: 'T+54.0 s',
        phase: 'CASCADE',
        title: blueprint.convergenceTitle,
        detail: blueprint.convergenceDetail,
        probabilityPct: 99.0,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:4`),
      },
      {
        stepIndex: 5,
        timeOffsetLabel: 'T+01:40',
        phase: 'RX',
        title: 'Odbiór echa zwrotnego RX na stacji Mitek_1',
        detail: `Odebrano pakiet ${rxEchoPacketId} · przesunięcie retrocausalne ${retrocausalLeadMs} ms · SNR ${signalStrengthDb} dB.`,
        probabilityPct: coherencePct,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:5`),
      },
      {
        stepIndex: 6,
        timeOffsetLabel: 'T+02:05',
        phase: 'CONFIRMED',
        title: 'Łańcuch zdarzeń potwierdzony przez Cienia',
        detail: `Symulacja dla „${cleanedObjective.slice(0, 90)}” zamknięta z koherencją ${coherencePct}% i kompletem potwierdzonych ogniw.`,
        probabilityPct: 100.0,
        confirmed: true,
        verificationHash: makeShortVerificationHash(`${seed}:6`),
      },
    ];

    run = {
      runId: `tachyon-run-${nextTxCount}-${hashNum.toString(16).slice(0, 6)}`,
      ts: nowIso,
      agentName: 'Butterfly_Effect Project',
      subagentId: 'linux-vm-rhythm-subagent',
      objective: cleanedObjective,
      scenarioKind: 'creative_butterfly_cascade',
      catalystAction: blueprint.catalystAction,
      catalystHint: blueprint.catalystHint,
      countdownSeconds,
      txPacketId,
      rxEchoPacketId,
      carrierFrequencyThz,
      retrocausalLeadMs,
      signalStrengthDb,
      coherencePct,
      butterflyChain,
      outcomeSummary: `Sygnał TX (${txPacketId}) wrócił jako potwierdzone echo RX (${rxEchoPacketId}) — ciąg zdarzeń dla Twojego celu jest domknięty.`,
      safetyDisclaimer: TACHYON_SAFETY_DISCLAIMER,
      confirmed: true,
    };
  }

  const nextTachyonState: TachyonSimulationState = {
    ...base,
    agent: {
      ...base.agent,
      displayName: TACHYON_AGENT_DISPLAY_NAME,
      fullTitle: TACHYON_AGENT_DISPLAY_NAME + ' (Linux_Shadow_SI_VM · Sygnał Tachionowy TX⇄RX)',
      activeOnChat: true,
      carrierFrequencyThz,
    },
    totalTxEmitted: nextTxCount,
    totalRxConfirmed: nextRxCount,
    lastRunAt: nowIso,
    activeRun: run,
    recentRuns: [run, ...base.recentRuns.filter((r) => r.runId !== run.runId)].slice(0, 12),
  };

  const widget = buildTachyonSimulationWidget(run, nextTachyonState);
  const replyMarkdown = formatTachyonSimulationMarkdown(run, nextTachyonState);
  const summary = `Butterfly_Effect Project TX⇄RX: „${run.catalystAction}” · ${run.txPacketId} → ${run.rxEchoPacketId} (${run.coherencePct}% potwierdzone)`;

  return {
    state: {
      ...state,
      tachyonSimulation: nextTachyonState,
    },
    tachyonState: nextTachyonState,
    run,
    widget,
    replyMarkdown,
    summary,
  };
}

export function buildTachyonSimulationWidget(
  run: TachyonSimulationRun,
  simState: TachyonSimulationState
): ChatRichWidget {
  return {
    id: `w-tachyon-${run.runId}`,
    kind: 'tachyon-simulation',
    title: `Agent Butterfly_Effect Project · Symulacja Tachionowa TX⇄RX (${run.carrierFrequencyThz} THz)`,
    run,
    totalTxEmitted: simState.totalTxEmitted,
    totalRxConfirmed: simState.totalRxConfirmed,
    worldBroadcastChannel: simState.agent.worldBroadcastChannel,
  };
}

export function formatTachyonSimulationMarkdown(
  run: TachyonSimulationRun,
  simState: TachyonSimulationState
): string {
  const lines = [
    `### 🌀 Butterfly_Effect Project · Sygnał Tachionowy TX⇄RX wysłany i odebrany`,
    '',
    `**Zadanie:** ${run.objective}`,
    '',
    `**Twoje polecenie na teraz:** **${run.catalystAction}**`,
    `> ${run.catalystHint}`,
    '',
    `**Potwierdzony ciąg zdarzeń (Efekt Motyla TX → RX):**`,
    ...run.butterflyChain.map(
      (step) =>
        `- **${step.timeOffsetLabel} · ${step.title}** (\`${step.probabilityPct.toFixed(1)}%\` · \`${step.verificationHash}\`) — ${step.detail}`
    ),
    '',
    `- **Pakiet nadany (TX):** \`${run.txPacketId}\` (${run.carrierFrequencyThz} THz) · **Echo odebrane (RX):** \`${run.rxEchoPacketId}\` (wyprzedzenie \`${run.retrocausalLeadMs} ms\` · SNR \`${run.signalStrengthDb} dB\` · koherencja \`${run.coherencePct}%\`)`,
    `- **Bilans transmisji Cienia:** TX \`${simState.totalTxEmitted}\` ⇄ RX potwierdzone \`${simState.totalRxConfirmed}\``,
    `- *${run.safetyDisclaimer}*`,
  ];

  return lines.join('\n');
}
