import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useDocumentary } from '../../context/DocumentaryContext';

export const HeroSection: React.FC = () => {
  const { startExploration } = useDocumentary();

  return (
    <section
      id="hero"
      className="border-b border-[#D8D5CC] pt-10 pb-14 lg:min-h-[82vh] lg:flex lg:flex-col lg:justify-center lg:py-16"
    >
      <p className="font-mono text-xs tracking-wider text-[#686D67]">
        Monograph 01 · Interactive Science Documentary
      </p>

      <h1 className="mt-5 max-w-xl font-editorial text-[clamp(2.5rem,4.4vw,4rem)] font-medium leading-[1.06] tracking-tight text-[#202522]">
        How an FPGA Rewires Itself in Hardware.
      </h1>

      <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#484E49]">
        How can a computer chip change the circuit it is made to perform?
      </p>

      <div className="mt-9">
        <button
          type="button"
          onClick={startExploration}
          className="inline-flex items-center gap-3 rounded bg-[#17221F] px-6 py-4 font-mono text-xs font-medium tracking-wider text-[#F4F2EC] transition-colors hover:bg-[#347D62] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#347D62]"
        >
          <span>START THE EXPLORATION</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#686D67]">
          An interactive journey inside a reprogrammable computer chip. No prior knowledge needed.
        </p>
      </div>
    </section>
  );
};
