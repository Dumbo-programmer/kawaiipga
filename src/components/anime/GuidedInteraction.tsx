import React from 'react';
import { ArrowRight, CheckCircle2, Play, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { useExperience } from '../../context/ExperienceContext';
import type { Bit } from '../../fpga/types';

export const GuidedInteraction: React.FC = () => {
  const {
    state,
    lastLutSummary,
    setInput,
    toggleLutBit,
    resetLutPreset,
    toggleFlipFlopD,
    pulseClock,
    connectBlocks,
    triggerReconfigSequence,
    resetReconfigToAnd,
    continueAutomatically,
    restartJourney,
  } = useExperience();

  const ch = state.currentChapter;
  const doc = state.docState;
  const waiting = state.waitingForInteraction;
  const isCelebrating = state.celebrationRemainingMs > 0;

  // Show interactive card at interaction checkpoints or during celebration feedback
  const shouldShow =
    waiting !== null ||
    isCelebrating ||
    (ch === 7 && doc.configurationStage >= 1) ||
    ch === 9;

  if (!shouldShow) return null;

  return (
    <div
      data-testid="guided-interaction-panel"
      className="rounded-2xl border-2 border-[#26334A]/15 bg-[#FFFDF9] p-4 shadow-sm"
    >
      {/* Chapter 3: Two Switch Inputs for AND Gate */}
      {ch === 3 && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            {(['A', 'B'] as const).map((which) => {
              const val = which === 'A' ? doc.inputA : doc.inputB;
              const isOn = val === 1;
              return (
                <button
                  key={which}
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  onClick={() => setInput(which, isOn ? 0 : 1)}
                  className={`flex min-h-[52px] items-center justify-between rounded-xl border-2 px-3.5 py-2.5 text-left font-bold transition-colors ${
                    isOn
                      ? 'border-[#1F5A8A] bg-[#CDE7F5] text-[#26334A]'
                      : 'border-[#26334A]/20 bg-[#FFF8ED] text-[#26334A]'
                  }`}
                >
                  <div>
                    <div className="font-mono text-xs">Input {which}</div>
                    <div className="text-sm">{isOn ? '1 (ON)' : '0 (OFF)'}</div>
                  </div>
                  <span
                    className={`rounded-lg px-2 py-1 font-mono text-xs font-bold ${
                      isOn ? 'bg-[#1F5A8A] text-white' : 'bg-[#26334A]/15 text-[#26334A]'
                    }`}
                  >
                    {val}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            data-testid="ch3-output-feedback"
            className={`mt-3 flex items-center justify-between rounded-xl border-2 px-4 py-2.5 font-mono text-sm font-bold ${
              doc.simulationOutput === 1
                ? 'border-[#1D6B48] bg-[#62B58B] text-[#26334A]'
                : 'border-[#26334A]/15 bg-[#FFF8ED] text-[#26334A]'
            }`}
          >
            <span>AND ({doc.inputA} &amp; {doc.inputB})</span>
            <span>Output Y = {doc.simulationOutput}</span>
          </div>
        </div>
      )}

      {/* Chapter 4: Editable 4-Cell LUT */}
      {ch === 4 && (
        <div>
          <p className="mb-2 text-xs font-bold text-[#7A4E00]">
            Tap any stored bit to rewrite this LUT:
          </p>
          <div className="grid grid-cols-4 gap-2">
            {(['00', '01', '10', '11'] as const).map((addr, idx) => {
              const bit = doc.lutConfiguration[idx as 0 | 1 | 2 | 3];
              return (
                <button
                  key={addr}
                  type="button"
                  onClick={() => toggleLutBit(idx as 0 | 1 | 2 | 3)}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border-2 px-2 py-2 font-mono transition-colors ${
                    bit === 1
                      ? 'border-[#7A4E00] bg-[#FFE5A3] text-[#26334A]'
                      : 'border-[#26334A]/20 bg-[#FFF8ED] text-[#26334A]'
                  }`}
                >
                  <span className="text-[10px] opacity-75">Slot {addr}</span>
                  <span className="text-base font-extrabold">{bit}</span>
                </button>
              );
            })}
          </div>
          <p data-testid="ch4-lut-summary" className="mt-2.5 text-xs font-semibold text-[#26334A]/85">
            {lastLutSummary}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => resetLutPreset('AND')}
              className="rounded-lg border border-[#26334A]/20 bg-[#FFF8ED] px-2.5 py-1 font-mono text-[11px] font-bold text-[#26334A] hover:bg-[#CDEBDD]"
            >
              Reset AND
            </button>
            <button
              type="button"
              onClick={() => resetLutPreset('XOR')}
              className="rounded-lg border border-[#26334A]/20 bg-[#FFF8ED] px-2.5 py-1 font-mono text-[11px] font-bold text-[#26334A] hover:bg-[#FFE5A3]"
            >
              Try XOR
            </button>
          </div>
        </div>
      )}

      {/* Chapter 5: D Flip-Flop Data Switch + Clock Pulse */}
      {ch === 5 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => toggleFlipFlopD(doc.flipFlopD === 1 ? 0 : 1)}
              className={`min-h-[48px] flex-1 rounded-xl border-2 px-4 py-2 font-mono text-xs font-bold ${
                doc.flipFlopD === 1
                  ? 'border-[#1F5A8A] bg-[#CDE7F5] text-[#26334A]'
                  : 'border-[#26334A]/20 bg-[#FFF8ED] text-[#26334A]'
              }`}
            >
              Data Input D = {doc.flipFlopD}
            </button>

            <button
              type="button"
              onClick={pulseClock}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#26334A] bg-[#FFE5A3] px-4 py-2 font-display text-sm font-extrabold text-[#26334A] shadow-[0_3px_0_#26334A] active:translate-y-0.5 active:shadow-none"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              <span>Send Clock Pulse</span>
            </button>
          </div>

          <div
            data-testid="ch5-ff-status"
            className="flex items-center justify-between rounded-xl border border-[#26334A]/15 bg-[#CDEBDD]/55 px-3.5 py-2 font-mono text-xs font-bold text-[#26334A]"
          >
            <span>Stored Output Q = {doc.flipFlopQ}</span>
            <span>Pulses: {doc.clockPulseCount}</span>
          </div>
        </div>
      )}

      {/* Chapter 6: Programmable Routing Switch */}
      {ch === 6 && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => connectBlocks(!doc.activeRouting)}
            className={`inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#26334A] px-5 py-2.5 font-display text-sm font-extrabold shadow-[0_3px_0_#26334A] active:translate-y-0.5 active:shadow-none ${
              doc.activeRouting
                ? 'bg-[#62B58B] text-[#26334A]'
                : 'bg-[#DCD5F4] text-[#26334A]'
            }`}
          >
            {doc.activeRouting ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Connected! (Disconnect)</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Connect Logic Blocks</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Chapter 7: Reconfigure AND -> XOR + Live XOR Verification */}
      {ch === 7 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {doc.configurationStage < 5 ? (
              <button
                type="button"
                onClick={triggerReconfigSequence}
                disabled={doc.configurationStage >= 1 && doc.configurationStage < 5}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#26334A] bg-[#FFE5A3] px-5 py-3 font-display text-base font-extrabold text-[#26334A] shadow-[0_4px_0_#26334A] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-65"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {doc.configurationStage >= 1 ? 'Rewiring Silicon Hardware...' : 'Reconfigure to XOR'}
                </span>
              </button>
            ) : (
              <div className="w-full space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border-2 border-[#1D6B48] bg-[#CDEBDD] px-3.5 py-2 font-mono text-xs font-bold text-[#26334A]">
                  <span>Active circuit: XOR [0, 1, 1, 0]</span>
                  <button
                    type="button"
                    onClick={resetReconfigToAnd}
                    className="underline hover:text-[#1D6B48]"
                  >
                    Reset to AND
                  </button>
                </div>

                {/* Live XOR Test Switches */}
                <div className="grid grid-cols-2 gap-2">
                  {(['A', 'B'] as const).map((which) => {
                    const val: Bit = which === 'A' ? doc.inputA : doc.inputB;
                    return (
                      <button
                        key={which}
                        type="button"
                        onClick={() => setInput(which, val === 1 ? 0 : 1)}
                        className={`min-h-[44px] rounded-xl border-2 px-3 py-1.5 font-mono text-xs font-bold ${
                          val === 1
                            ? 'border-[#1F5A8A] bg-[#CDE7F5] text-[#26334A]'
                            : 'border-[#26334A]/20 bg-[#FFF8ED] text-[#26334A]'
                        }`}
                      >
                        Switch {which}: {val}
                      </button>
                    );
                  })}
                </div>
                <div className="text-center font-mono text-xs font-bold text-[#26334A]">
                  {doc.inputA} XOR {doc.inputB} = Output Y: {doc.simulationOutput}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chapter 9: Final Celebration Recap & Replay */}
      {ch === 9 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] font-semibold text-[#26334A]">
            <div className="rounded-xl bg-[#CDEBDD]/70 p-2.5">LUTs store rules in memory</div>
            <div className="rounded-xl bg-[#CDE7F5]/70 p-2.5">Flip-Flops hold clocked state</div>
            <div className="rounded-xl bg-[#DCD5F4]/70 p-2.5">Switches wire logic paths</div>
            <div className="rounded-xl bg-[#FFE5A3]/70 p-2.5">Bitstreams rewire the chip</div>
          </div>
          <button
            type="button"
            onClick={restartJourney}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#26334A] bg-[#62B58B] px-5 py-2.5 font-display text-sm font-extrabold text-[#26334A] shadow-[0_3px_0_#26334A]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Replay Entire Journey</span>
          </button>
          <p className="pt-1 text-center text-xs font-semibold text-[#26334A]/70">
            Made by Tawhid B. · Entry for HackClub Explorables
          </p>
        </div>
      )}

      {/* Gentle Continue / Auto-Continue Escape Hatch */}
      {waiting && ch !== 9 && (
        <div className="mt-3 flex items-center justify-end border-t border-[#26334A]/10 pt-2.5">
          <button
            type="button"
            onClick={continueAutomatically}
            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#1F5A8A] hover:underline"
          >
            <span>Continue automatically</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
