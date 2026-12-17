import React from 'react';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, TechnicalNote } from './EditorialPrimitives';

const ARCHITECTURE_ITEMS: {
  id: 'all' | 'logic' | 'routing' | 'io';
  num: string;
  name: string;
  explanation: string;
  accent: string;
}[] = [
  {
    id: 'logic',
    num: '01',
    name: 'Logic blocks',
    explanation: 'Logic blocks are the parts that perform digital operations, like checking conditions or combining signals.',
    accent: 'text-[#28644E]',
  },
  {
    id: 'routing',
    num: '02',
    name: 'Routing resources',
    explanation: 'Routing resources are the grid of metal tracks and electronic switches that let those blocks communicate.',
    accent: 'text-[#2B6286]',
  },
  {
    id: 'io',
    num: '03',
    name: 'Input/output connections',
    explanation: 'Input and output pins around the edge carry electrical signals between the chip and the outside world.',
    accent: 'text-[#946218]',
  },
];

export const ArchitectureExplanation: React.FC = () => {
  const { state, setArchitectureFocus } = useDocumentary();

  return (
    <section
      id="chapter-02"
      data-chapter-section="2"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="02"
        label="OPEN THE CHIP"
        title="Inside the silicon fabric."
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          If you lift off the dark protective cover of an FPGA, you do not find one tangled circuit. Instead, you find a neat, repeating city of hardware arranged in rows and columns.
        </p>
        <p className="text-[#4A504B]">
          Engineers call this grid a <strong className="text-[#202522]">fabric</strong>. Select any of the three core parts below to spotlight it inside the chip.
        </p>
      </div>

      {/* Numbered Architecture Index */}
      <div className="mt-8 space-y-3">
        {ARCHITECTURE_ITEMS.map((item) => {
          const isFocused = state.architectureFocus === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setArchitectureFocus(isFocused ? 'all' : item.id)}
              className={`block w-full rounded border px-5 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#347D62] ${
                isFocused
                  ? 'border-[#17221F] bg-[#17221F] text-[#F4F2EC]'
                  : 'border-[#D8D5CC] bg-white/55 text-[#202522] hover:border-[#686D67]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-3">
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isFocused ? 'text-[#D79A42]' : item.accent
                    }`}
                  >
                    {item.num}.
                  </span>
                  <span className="font-editorial text-xl font-medium">{item.name}</span>
                </div>
                <span
                  className={`font-mono text-[11px] whitespace-nowrap shrink-0 ${
                    isFocused ? 'text-[#C6CBC3]' : 'text-[#686D67]'
                  }`}
                >
                  {isFocused ? 'Highlighted (click to show all)' : 'Highlight'}
                </span>
              </div>
              <p
                className={`mt-1.5 text-sm leading-relaxed ${
                  isFocused ? 'text-[#E3E7E1]' : 'text-[#4A504B]'
                }`}
              >
                {item.explanation}
              </p>
            </button>
          );
        })}
      </div>

      <TechnicalNote title="How a real FPGA scales this grid">
        This documentary illustrates a 4×4 grid of 16 Configurable Logic Blocks (CLBs) so every signal path is easy to follow. Commercial FPGAs repeat this exact same cellular structure across tens of thousands of CLBs, plus dedicated memory blocks and fast clock networks.
      </TechnicalNote>
    </section>
  );
};
