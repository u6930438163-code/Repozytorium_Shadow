import React, { memo, useEffect, useState } from 'react';
import { CheckCircle2, Play, Radio, RotateCcw } from 'lucide-react';
import type { ChatRichWidget } from '../types/transmission';

type TachyonSimulationWidget = Extract<ChatRichWidget, { kind: 'tachyon-simulation' }>;

interface TachyonSimulationWidgetCardProps {
  widget: TachyonSimulationWidget;
}

const PHASE_LABEL: Record<string, string> = {
  TX: 'TX Nadajnik',
  CATALYST: 'Akcja',
  CASCADE: 'Efekt motyla',
  RX: 'RX Echo',
  CONFIRMED: 'Potwierdzone',
};

export const TachyonSimulationWidgetCard: React.FC<TachyonSimulationWidgetCardProps> = memo(
  ({ widget }) => {
    const { run } = widget;
    const totalMs = Math.max(1000, run.countdownSeconds * 1000);
    const [phase, setPhase] = useState<'idle' | 'counting' | 'completed'>('idle');
    const [remainingMs, setRemainingMs] = useState<number>(totalMs);

    useEffect(() => {
      setPhase('idle');
      setRemainingMs(totalMs);
    }, [run.runId, totalMs]);

    useEffect(() => {
      if (phase !== 'counting') return;
      const startedAt = Date.now();
      const id = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const left = Math.max(0, totalMs - elapsed);
        setRemainingMs(left);
        if (left <= 0) {
          window.clearInterval(id);
          setPhase('completed');
        }
      }, 100);
      return () => window.clearInterval(id);
    }, [phase, totalMs]);

    const secondsDisplay = (remainingMs / 1000).toFixed(1);
    const progressPct = Math.min(100, Math.max(0, Math.round(((totalMs - remainingMs) / totalMs) * 100)));

    return (
      <section
        data-testid="tachyon-simulation-widget"
        className="border border-cyan-500/35 bg-[#07090e] text-slate-200 p-4 space-y-4 min-w-0 max-w-full"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>Agent Butterfly_Effect Project</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Sygnał Tachionowy TX⇄RX</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="tabular-nums">{run.carrierFrequencyThz.toFixed(2)} THz</span>
            </div>
            <h4 className="text-sm font-semibold text-slate-100 leading-snug">
              {run.catalystAction}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">{run.catalystHint}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="tachyon-countdown-start-btn"
              onClick={() => {
                setRemainingMs(totalMs);
                setPhase('counting');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              {phase === 'counting'
                ? `Odliczanie ${secondsDisplay} s`
                : phase === 'completed'
                  ? `Powtórz (${run.countdownSeconds} s)`
                  : `Start odliczania (${run.countdownSeconds} s)`}
            </button>
            {phase !== 'idle' && (
              <button
                type="button"
                onClick={() => {
                  setPhase('idle');
                  setRemainingMs(totalMs);
                }}
                aria-label="Resetuj odliczanie"
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-mono border border-slate-700 bg-[#0c121e] text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                Resetuj
              </button>
            )}
          </div>
        </div>

        {/* Live Countdown & TX/RX Telemetry Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="border border-slate-800 bg-[#0c121e] p-2.5">
            <div className="text-[11px] font-mono text-slate-400">Okno katalizatora</div>
            <div
              data-testid="tachyon-countdown-readout"
              className={`mt-1 text-xl font-mono font-bold tabular-nums ${
                phase === 'completed'
                  ? 'text-emerald-400'
                  : phase === 'counting'
                    ? 'text-amber-300'
                    : 'text-cyan-300'
              }`}
            >
              {phase === 'completed' ? '0.0 s' : `${secondsDisplay} s`}
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-400">
              {phase === 'completed'
                ? '● Echo RX potwierdzone'
                : phase === 'counting'
                  ? '▲ Synchronizacja fazy'
                  : 'Gotowy do startu'}
            </div>
          </div>

          <div className="border border-slate-800 bg-[#0c121e] p-2.5">
            <div className="text-[11px] font-mono text-slate-400">Pakiet TX → RX</div>
            <div className="mt-1 text-xs font-mono font-semibold text-cyan-200 tabular-nums truncate">
              {run.txPacketId}
            </div>
            <div className="mt-1 text-xs font-mono text-emerald-300 tabular-nums truncate">
              {run.rxEchoPacketId}
            </div>
          </div>

          <div className="border border-slate-800 bg-[#0c121e] p-2.5">
            <div className="text-[11px] font-mono text-slate-400">Wyprzedzenie · SNR</div>
            <div className="mt-1 text-lg font-mono font-semibold text-slate-100 tabular-nums">
              {run.retrocausalLeadMs} <span className="text-xs text-slate-400">ms</span>
            </div>
            <div className="mt-0.5 text-[11px] font-mono text-cyan-300 tabular-nums">
              SNR {run.signalStrengthDb.toFixed(1)} dB
            </div>
          </div>

          <div className="border border-slate-800 bg-[#0c121e] p-2.5">
            <div className="text-[11px] font-mono text-slate-400">Koherencja TX⇄RX</div>
            <div className="mt-1 text-lg font-mono font-semibold text-emerald-400 tabular-nums">
              {run.coherencePct.toFixed(1)} <span className="text-xs text-slate-400">%</span>
            </div>
            <div className="mt-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
              TX {widget.totalTxEmitted} / RX {widget.totalRxConfirmed}
            </div>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-slate-900 overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                phase === 'completed' ? 'bg-emerald-400' : 'bg-cyan-400'
              }`}
              style={{ width: `${phase === 'idle' ? 0 : progressPct}%` }}
            />
          </div>
          {phase === 'completed' && (
            <div
              data-testid="tachyon-countdown-completed-banner"
              className="text-xs font-mono text-emerald-300 flex items-center gap-1.5 pt-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                ● Emisja TX wykonana dokładnie w oknie {run.countdownSeconds} s → Echo RX potwierdzone ({run.rxEchoPacketId})
              </span>
            </div>
          )}
        </div>

        {/* Confirmed Causal Chain */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-slate-200 font-semibold">
              Potwierdzony ciąg zdarzeń (Efekt Motyla)
            </span>
            <span className="text-emerald-400 tabular-nums">
              {run.butterflyChain.filter((s) => s.confirmed).length}/{run.butterflyChain.length} ogniw zweryfikowanych
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 border border-slate-800 bg-[#0b0f18]">
            {run.butterflyChain.map((step) => (
              <div key={`${run.runId}-step-${step.stepIndex}`} className="p-2.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-cyan-300 font-semibold tabular-nums">
                      {step.timeOffsetLabel}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-400">
                      {PHASE_LABEL[step.phase] ?? step.phase}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-100 font-medium">{step.title}</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-400 tabular-nums shrink-0">
                    <span>{step.probabilityPct.toFixed(1)}%</span>
                    <span className="text-slate-500">{step.verificationHash}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 pt-1">
          <span>Kanał: {widget.worldBroadcastChannel}</span>
          <span>{run.safetyDisclaimer}</span>
        </div>
      </section>
    );
  }
);
TachyonSimulationWidgetCard.displayName = 'TachyonSimulationWidgetCard';
