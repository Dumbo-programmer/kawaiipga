import React from 'react';
import { Zap } from 'lucide-react';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, PhysicalSwitch, TechnicalNote } from './EditorialPrimitives';

export const FlipFlopExplanation: React.FC = () => {
  const { state, toggleFlipFlopD, pulseClock } = useDocumentary();
  const samples = state.waveformHistory;
  const colWidth = 42;
  const startX = 48;

  const buildPath = (getter: (s: (typeof samples)[number]) => 0 | 1, yHigh: number, yLow: number) => {
    if (samples.length === 0) return '';
    let d = '';
    samples.forEach((s, idx) => {
      const x = startX + idx * colWidth;
      const y = getter(s) === 1 ? yHigh : yLow;
      if (idx === 0) {
        d += `M ${x} ${y}`;
      } else {
        const prevY = getter(samples[idx - 1]) === 1 ? yHigh : yLow;
        if (prevY !== y) d += ` L ${x} ${prevY} L ${x} ${y}`;
        else d += ` L ${x} ${y}`;
      }
      d += ` L ${x + colWidth} ${y}`;
    });
    return d;
  };

  return (
    <section
      id="chapter-05"
      data-chapter-section="5"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="05"
        label="THE FLIP-FLOP"
        title="Remembering a value over time."
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          Not every digital component reacts instantly like an AND gate. Computers also need memory to remember what happened a moment ago.
        </p>
        <p>
          A <strong className="font-semibold">D flip-flop</strong> remembers a bit. It can keep that stored value even after the input changes.
        </p>
      </div>

      {/* Clear D / CLK / Q definitions */}
      <dl className="mt-6 grid max-w-xl grid-cols-1 gap-3 border-y border-[#D8D5CC] py-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="font-mono text-xs font-semibold text-[#2B6286]">D (Data Input)</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[#4A504B]">The new 0 or 1 value waiting at the door.</dd>
        </div>
        <div>
          <dt className="font-mono text-xs font-semibold text-[#946218]">CLK (Clock)</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[#4A504B]">The heartbeat pulse telling the chip when to save.</dd>
        </div>
        <div>
          <dt className="font-mono text-xs font-semibold text-[#28644E]">Q (Stored Output)</dt>
          <dd className="mt-1 text-xs leading-relaxed text-[#4A504B]">The remembered bit held steady between pulses.</dd>
        </div>
      </dl>

      {/* Guided Interaction + Simple Waveform */}
      <div className="mt-8 max-w-xl rounded border border-[#D8D5CC] bg-[#ECEAE2] p-5 sm:p-6">
        <p className="font-mono text-xs font-semibold text-[#2B6286]">TEST MEMORY CAPTURE</p>
        <p className="mt-1 text-sm text-[#202522]">
          Flip <strong>D</strong> first—notice <strong>Q</strong> waits. Then press <strong>SEND CLOCK PULSE</strong> to capture D into Q.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PhysicalSwitch
            label="Data Input D"
            value={state.flipFlopD}
            onToggle={() => toggleFlipFlopD()}
          />

          <button
            type="button"
            onClick={pulseClock}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded bg-[#17221F] px-5 py-3 font-mono text-xs font-medium tracking-wider text-[#F4F2EC] transition-colors hover:bg-[#347D62] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#347D62]"
          >
            <Zap className="h-4 w-4 text-[#D79A42]" aria-hidden="true" />
            <span>SEND CLOCK PULSE</span>
          </button>
        </div>

        {/* Simple Waveform Graph */}
        <div className="mt-4 overflow-hidden rounded border border-[#2A3A35] bg-[#17221F] p-3 text-[#F4F2EC]">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#C6CBC3]">
            <span>TIMING WAVEFORM</span>
            <span data-testid="ch5-ff-readout" className="text-[#8CD6B9] tabular-nums">
              D={state.flipFlopD} · Stored Q={state.flipFlopQ} · Pulses={state.clockPulseCount}
            </span>
          </div>
          <svg viewBox="0 0 400 132" className="mt-2 w-full select-none" aria-label="D Flip-Flop timing waveform">
            {/* Row guides */}
            <text x="8" y="28" className="fill-[#8AC4E8] font-mono text-[10px]">D</text>
            <text x="8" y="68" className="fill-[#F3C884] font-mono text-[10px]">CLK</text>
            <text x="8" y="108" className="fill-[#8CD6B9] font-mono text-[10px]">Q</text>

            <line x1="44" y1="34" x2="390" y2="34" stroke="#263530" strokeWidth="1" />
            <line x1="44" y1="74" x2="390" y2="74" stroke="#263530" strokeWidth="1" />
            <line x1="44" y1="114" x2="390" y2="114" stroke="#263530" strokeWidth="1" />

            <path d={buildPath((s) => s.d, 14, 34)} fill="none" stroke="#397BA5" strokeWidth="2.2" />
            <path d={buildPath((s) => s.clk, 54, 74)} fill="none" stroke="#D79A42" strokeWidth="2.2" />
            <path d={buildPath((s) => s.q, 94, 114)} fill="none" stroke="#347D62" strokeWidth="2.4" />
          </svg>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#4A504B]">
          {state.completedInteractions.ch5ClockPulsed
            ? `On your clock pulse, the flip-flop captured D=${state.flipFlopD} and saved it at Q=${state.flipFlopQ}. Try changing D again without pulsing the clock—Q keeps holding ${state.flipFlopQ}!`
            : 'Right now D is waiting at the input, but Q will not change until a rising clock pulse arrives.'}
        </p>
      </div>

      <TechnicalNote title="Why millions of flip-flops share one clock">
        Rising-edge triggering keeps entire circuits synchronized: signals finish racing through LUTs between ticks, then every flip-flop across the chip samples its next bit simultaneously on the clock edge.
      </TechnicalNote>
    </section>
  );
};
