import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader } from './EditorialPrimitives';

export const ChapterIntroduction: React.FC = () => {
  const { state, togglePreviewCircuit, scrollToChapter } = useDocumentary();

  return (
    <section
      id="chapter-01"
      data-chapter-section="1"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="01"
        label="MEET THE CHIP"
        title="What if you could change what a computer chip does without changing the chip itself?"
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          Inside most everyday devices—a microwave timer, a game controller, or a smartphone camera—the computer chips are permanent. Their microscopic circuits are etched once at the factory to do one fixed job.
        </p>
        <p>
          A <strong className="font-semibold">Field-Programmable Gate Array (FPGA)</strong> is built differently. Its internal logic and wiring remain blank until you configure them—even years after the chip is manufactured.
        </p>
        <p className="text-[#4A504B]">
          Look at the silicon die in the diagram: the exact same chip can act as an <strong className="text-[#202522]">AND circuit</strong> one moment, and an <strong className="text-[#202522]">XOR circuit</strong> the next.
        </p>
      </div>

      {/* Simple inline preview switch between the two circuits shown on the persistent chip */}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs text-[#686D67]">Compare on the same die:</span>
        <div className="inline-flex rounded border border-[#C6CBC3] bg-[#EAE7DF] p-0.5">
          <button
            type="button"
            onClick={() => togglePreviewCircuit('AND')}
            className={`rounded-sm px-3.5 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
              state.activeCircuit === 'AND'
                ? 'bg-[#17221F] font-medium text-[#F4F2EC]'
                : 'text-[#4A504B] hover:text-[#202522]'
            }`}
          >
            Circuit 1: AND
          </button>
          <button
            type="button"
            onClick={() => togglePreviewCircuit('XOR')}
            className={`rounded-sm px-3.5 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
              state.activeCircuit === 'XOR'
                ? 'bg-[#17221F] font-medium text-[#F4F2EC]'
                : 'text-[#4A504B] hover:text-[#202522]'
            }`}
          >
            Circuit 2: XOR
          </button>
        </div>
      </div>

      <div className="mt-10 border-t border-[#D8D5CC] pt-7">
        <p className="text-sm font-medium text-[#202522]">Let&rsquo;s see what is inside.</p>
        <button
          type="button"
          onClick={() => scrollToChapter(2)}
          className="mt-3 inline-flex items-center gap-2.5 rounded bg-[#347D62] px-5 py-3 font-mono text-xs font-medium tracking-wider text-[#F4F2EC] transition-colors hover:bg-[#28644E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#347D62]"
        >
          <span>CONTINUE</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
