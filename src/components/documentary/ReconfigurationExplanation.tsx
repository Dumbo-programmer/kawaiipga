import React, { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { ReconfigStage } from '../../fpga/documentaryState';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, PhysicalSwitch } from './EditorialPrimitives';

const RECONFIG_STEPS: { stage: ReconfigStage; title: string; detail: string }[] = [
  {
    stage: 1,
    title: 'Step 1 · Old AND Configuration Identified',
    detail: 'The chip currently holds AND bits [0, 0, 0, 1] inside CLB [1,1] with single-block routing active.',
  },
  {
    stage: 2,
    title: 'Step 2 · New Configuration Data Arrives',
    detail: 'Binary configuration data streams into the chip—carrying new LUT values and switch settings.',
  },
  {
    stage: 3,
    title: 'Step 3 · LUT Memory Bits Rewrite (0001 → 0110)',
    detail: 'Inside the same logic block, memory cells flip to store XOR: output is 1 only when A and B differ.',
  },
  {
    stage: 4,
    title: 'Step 4 · Routing Connections Rewire',
    detail: 'Old AND path switches open and fade; new XOR switch-matrix routes illuminate across the fabric.',
  },
  {
    stage: 5,
    title: 'Step 5 · New XOR Circuit Ready',
    detail: 'The physical silicon never moved—yet the hardware on the die is now an XOR circuit.',
  },
];

export const ReconfigurationExplanation: React.FC = () => {
  const { state, setReconfigStage, setInput } = useDocumentary();
  const [autoRunning, setAutoRunning] = useState(false);

  useEffect(() => {
    if (!autoRunning) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setReconfigStage(5);
      setAutoRunning(false);
      return;
    }

    const timer = window.setInterval(() => {
      const next = (state.configurationStage + 1) as ReconfigStage;
      if (next >= 5) {
        setReconfigStage(5);
        setAutoRunning(false);
      } else {
        setReconfigStage(next);
      }
    }, 1150);

    return () => window.clearInterval(timer);
  }, [autoRunning, state.configurationStage, setReconfigStage]);

  const startSequence = () => {
    setReconfigStage(1);
    setAutoRunning(true);
  };

  const resetToAnd = () => {
    setAutoRunning(false);
    setReconfigStage(0);
  };

  const isXorLive = state.configurationStage >= 5;

  return (
    <section
      id="chapter-07"
      data-chapter-section="7"
      className="scroll-mt-16 -mx-5 rounded border border-[#2A3A35] bg-[#17221F] px-5 py-16 text-[#F4F2EC] sm:mx-0 sm:px-8 md:py-24"
    >
      <ChapterHeader
        number="07"
        label="RECONFIGURATION"
        title="Same chip. Different circuit."
        dark
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#E3E7E1]">
        <p>
          You now know every piece of the puzzle: logic blocks hold LUTs and flip-flops, and switch matrices connect them along fixed metal tracks.
        </p>
        <p className="text-[#C6CBC3]">
          Right now, the chip in the diagram is wired as an <strong className="text-[#F4F2EC]">AND gate</strong> (<span className="font-mono text-[#D79A42]">0001</span>). Watch every subsystem update together as we load a brand-new configuration.
        </p>
      </div>

      {/* Prompt + Primary Action */}
      <div className="mt-8 border-t border-[#2A3A35] pt-6">
        <p className="text-sm font-medium text-[#F4F2EC]">
          Let&rsquo;s change this chip into an XOR circuit.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={startSequence}
            className="inline-flex items-center gap-2.5 rounded bg-[#D79A42] px-5 py-3.5 font-mono text-xs font-semibold tracking-wider text-[#202522] transition-colors hover:bg-[#E7AD56] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D79A42]"
          >
            <span>RECONFIGURE THE CHIP</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          {state.configurationStage > 0 && (
            <button
              type="button"
              onClick={resetToAnd}
              className="inline-flex items-center gap-1.5 rounded border border-[#3B4D47] px-3.5 py-2.5 font-mono text-xs text-[#C6CBC3] transition-colors hover:border-[#C6CBC3] hover:text-[#F4F2EC] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset to AND</span>
            </button>
          )}
        </div>
      </div>

      {/* 5-Step Animated Timeline */}
      <ol className="mt-8 space-y-2.5">
        {RECONFIG_STEPS.map((step) => {
          const isCurrent = state.configurationStage === step.stage;
          const isDone = state.configurationStage > step.stage;
          return (
            <li key={step.stage}>
              <button
                type="button"
                onClick={() => {
                  setAutoRunning(false);
                  setReconfigStage(step.stage);
                }}
                className={`block w-full rounded border px-4 py-3 text-left transition-colors ${
                  isCurrent
                    ? 'border-[#D79A42] bg-[#242A1E]'
                    : isDone
                      ? 'border-[#347D62]/60 bg-[#1A2D26]'
                      : 'border-[#273631] bg-[#121B18] opacity-70 hover:opacity-100'
                }`}
              >
                <div className="font-mono text-xs font-medium text-[#D79A42]">
                  {step.title}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[#E3E7E1]">{step.detail}</p>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Step 6: Interactive XOR Verification Switches */}
      <div className="mt-8 rounded border border-[#2F433C] bg-[#121B18] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-[#8CD6B9]">
            STEP 6 · TEST THE RECONFIGURED CIRCUIT
          </span>
          <span className="font-mono text-xs text-[#C6CBC3]">
            Active Mode: <strong className="text-[#F4F2EC]">{state.activeCircuit}</strong>
          </span>
        </div>

        <p className="mt-2 text-sm text-[#C6CBC3]">
          {isXorLive
            ? 'The silicon chip did not change—only its configuration did. Flip Switch A and Switch B below to test XOR (Output is 1 when A and B are different).'
            : 'Press RECONFIGURE THE CHIP above (or click Step 5) to finish loading XOR, or test the switches right now to compare before and after.'}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PhysicalSwitch
            label="Input Switch A"
            value={state.inputA}
            onToggle={() => setInput('A', state.inputA === 1 ? 0 : 1)}
            dark
          />
          <PhysicalSwitch
            label="Input Switch B"
            value={state.inputB}
            onToggle={() => setInput('B', state.inputB === 1 ? 0 : 1)}
            dark
          />
        </div>

        <div
          data-testid="ch7-reconfig-output"
          className={`mt-4 flex items-center justify-between rounded border px-4 py-3 font-mono text-xs transition-colors ${
            state.simulationOutput === 1
              ? 'border-[#347D62] bg-[#347D62]/25 text-[#F4F2EC]'
              : 'border-[#354640] bg-[#17221F] text-[#C6CBC3]'
          }`}
        >
          <span>
            {state.activeCircuit} Output ({state.inputA} {state.activeCircuit === 'XOR' ? '^' : '&'}{' '}
            {state.inputB})
          </span>
          <span className="text-sm font-semibold tabular-nums">
            Output Y = {state.simulationOutput}
          </span>
        </div>
      </div>
    </section>
  );
};
