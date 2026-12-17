import React from 'react';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, PhysicalSwitch } from './EditorialPrimitives';

export const LUTLogicIntro: React.FC = () => {
  const { state, setInput } = useDocumentary();
  const bothOn = state.inputA === 1 && state.inputB === 1;

  return (
    <section
      id="chapter-03"
      data-chapter-section="3"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="03"
        label="DIGITAL LOGIC"
        title="Teaching the chip to think."
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          Inside a digital chip, every signal is simply an electrical voltage representing one of two states:
        </p>

        <div className="grid grid-cols-2 gap-4 border-y border-[#D8D5CC] py-4 font-mono text-sm">
          <div>
            <span className="font-semibold text-[#686D67]">0</span>{' '}
            <span className="text-[#202522]">means OFF</span>
          </div>
          <div>
            <span className="font-semibold text-[#28644E]">1</span>{' '}
            <span className="text-[#202522]">means ON</span>
          </div>
        </div>

        <p>
          Logic blocks combine these signals using simple rules. One of the most common rules is called an <strong className="font-semibold">AND gate</strong>: its output turns ON (<span className="font-mono font-semibold">1</span>) only when <strong className="font-semibold">both</strong> inputs are ON.
        </p>
      </div>

      {/* Explicit Guided Interaction */}
      <div className="mt-8 max-w-xl rounded border border-[#D8D5CC] bg-[#ECEAE2] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-mono text-xs font-semibold text-[#28644E]">TRY IT ON THE CHIP</p>
          <p className="text-sm font-medium text-[#202522]">Try turning both switches ON.</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PhysicalSwitch
            label="Input Switch A"
            value={state.inputA}
            onToggle={() => setInput('A', state.inputA === 1 ? 0 : 1)}
          />
          <PhysicalSwitch
            label="Input Switch B"
            value={state.inputB}
            onToggle={() => setInput('B', state.inputB === 1 ? 0 : 1)}
          />
        </div>

        {/* Immediate Feedback Connected to Persistent Chip */}
        <div
          data-testid="ch3-output-feedback"
          className={`mt-4 flex items-center justify-between rounded border px-4 py-3 ${
            bothOn
              ? 'border-[#225844] bg-[#2B6E55] text-white'
              : 'border-[#C6CBC3] bg-[#F4F2EC] text-[#202522]'
          }`}
        >
          <span className="font-mono text-xs">
            AND Result ({state.inputA} AND {state.inputB})
          </span>
          <span className="font-mono text-base font-semibold tabular-nums">
            Output Y = {state.simulationOutput} {state.simulationOutput === 1 ? '(ON)' : '(OFF)'}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#4A504B]">
          {bothOn
            ? 'Both Switch A and Switch B are 1, so electricity flows through the AND block in the diagram and lights Output Y = 1.'
            : state.inputA === 0 && state.inputB === 0
              ? 'Both switches are OFF (0), so Output Y stays OFF (0). Flip both switches ON to satisfy the AND rule.'
              : 'Only one switch is ON right now. For an AND circuit, both inputs must be 1 before Output Y turns ON.'}
        </p>
      </div>
    </section>
  );
};
