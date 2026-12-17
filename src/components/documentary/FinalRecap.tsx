import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader } from './EditorialPrimitives';

const SUMMARY_CHAIN = [
  '1. An engineer describes a circuit.',
  '2. Tools determine how to map and wire it.',
  '3. Configuration data (a bitstream) is generated.',
  '4. The FPGA receives that configuration.',
  '5. Its logic blocks and routing implement the circuit.',
];

const CONCEPTS_LEARNED = [
  {
    term: 'Logic Blocks & LUTs',
    summary: 'Tiny stored truth tables let one hardware cell act like any digital gate.',
  },
  {
    term: 'Flip-Flops',
    summary: 'Clocked memory elements remember values between ticks so circuits keep time.',
  },
  {
    term: 'Programmable Routing',
    summary: 'Electronic switches link fixed metal wires without ever moving physical silicon.',
  },
  {
    term: 'Reconfiguration',
    summary: 'Loading new bits rewires the exact same chip into a completely different circuit.',
  },
];

export const FinalRecap: React.FC = () => {
  const { resetExperience } = useDocumentary();

  return (
    <section
      id="chapter-09"
      data-chapter-section="9"
      className="scroll-mt-16 py-16 md:py-24"
    >
      <ChapterHeader
        number="09"
        label="THE COMPLETE PICTURE"
        title="One chip. Many possible circuits."
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          Look at the full zoomed-out FPGA in the figure. Every piece you explored—I/O pins, Lookup Tables, Flip-Flops, and switch-matrix tracks—works together as one programmable fabric.
        </p>
      </div>

      {/* Visual Process Summary */}
      <ol className="mt-8 max-w-xl space-y-2 border-y border-[#D8D5CC] py-6">
        {SUMMARY_CHAIN.map((item) => (
          <li key={item} className="font-mono text-xs leading-relaxed text-[#202522]">
            {item}
          </li>
        ))}
      </ol>

      {/* Concise 4-Concept Recap */}
      <div className="mt-8 max-w-xl">
        <p className="font-mono text-xs font-medium text-[#686D67]">WHAT YOU LEARNED</p>
        <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          {CONCEPTS_LEARNED.map((item) => (
            <div key={item.term}>
              <dt className="font-editorial text-lg font-medium text-[#202522]">{item.term}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#4A504B]">{item.summary}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-12 border-t border-[#D8D5CC] pt-8">
        <p className="font-editorial text-2xl italic text-[#202522]">
          The silicon stayed the same. Its configuration rewrote the hardware.
        </p>
        <button
          type="button"
          onClick={resetExperience}
          className="mt-5 inline-flex items-center gap-2 rounded border border-[#C6CBC3] bg-white/70 px-4 py-2.5 font-mono text-xs font-medium text-[#202522] transition-colors hover:border-[#202522] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Start Over from the Beginning</span>
        </button>
      </div>
    </section>
  );
};
