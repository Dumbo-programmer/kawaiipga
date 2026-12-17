import React from 'react';
import { Cable, RotateCcw } from 'lucide-react';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, TechnicalNote } from './EditorialPrimitives';

export const RoutingExplanation: React.FC = () => {
  const { state, connectBlocks } = useDocumentary();
  const isConnected = state.activeRouting;

  return (
    <section
      id="chapter-06"
      data-chapter-section="6"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="06"
        label="PROGRAMMABLE ROUTING"
        title="How the parts connect."
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          Logic blocks are useful only when they can communicate. To build anything bigger than a single gate, the output of one block must travel into the input of another.
        </p>
        <p>
          Inside an FPGA, copper wires never physically bend or move. Instead, rows and columns of fixed metal tracks meet at tiny <strong className="font-semibold">electronic switch matrices</strong>. Changing configuration bits turns those microscopic switches ON or OFF.
        </p>
      </div>

      {/* Clear Before & After Comparison */}
      <div className="mt-7 grid max-w-xl grid-cols-1 gap-4 border-y border-[#D8D5CC] py-5 sm:grid-cols-2">
        <div className={`rounded border p-4 transition-colors ${!isConnected ? 'border-[#202522] bg-white/70' : 'border-[#D8D5CC] opacity-65'}`}>
          <div className="font-mono text-[11px] font-semibold text-[#686D67]">BEFORE</div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#202522]">
            Block A and Block B sit side by side with an open switch between them. No signal can cross.
          </p>
        </div>

        <div className={`rounded border p-4 transition-colors ${isConnected ? 'border-[#347D62] bg-[#347D62]/10' : 'border-[#D8D5CC] opacity-65'}`}>
          <div className="font-mono text-[11px] font-semibold text-[#28644E]">AFTER</div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#202522]">
            The switch closes, linking Block A to Block B along the existing track so signals flow across.
          </p>
        </div>
      </div>

      {/* One Primary Interaction */}
      <div className="mt-8 max-w-xl rounded border border-[#D8D5CC] bg-[#ECEAE2] p-5 sm:p-6">
        <p className="font-mono text-xs font-semibold text-[#2B6286]">ACTIVATE A ROUTE</p>
        <p className="mt-1 text-sm text-[#202522]">
          {isConnected
            ? 'The switch matrix bridge between Block A and Block B is closed—watch the blue signal travel across in the diagram.'
            : 'Press the button below to close the switch connecting Logic Block A to Logic Block B.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!isConnected ? (
            <button
              type="button"
              onClick={() => connectBlocks(true)}
              className="inline-flex items-center gap-2.5 rounded bg-[#397BA5] px-5 py-3.5 font-mono text-xs font-medium tracking-wider text-[#F4F2EC] transition-colors hover:bg-[#2B6286] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#397BA5]"
            >
              <Cable className="h-4 w-4" aria-hidden="true" />
              <span>CONNECT THE BLOCKS</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => connectBlocks(false)}
              className="inline-flex items-center gap-2 rounded border border-[#686D67] bg-[#F4F2EC] px-4 py-2.5 font-mono text-xs font-medium text-[#202522] transition-colors hover:border-[#202522] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Disconnect to Compare Before &amp; After</span>
            </button>
          )}
        </div>
      </div>

      <TechnicalNote title="Pass transistors and routing multiplexers">
        In real silicon, each switch-matrix junction is built from microscopic CMOS pass transistors and buffered multiplexers controlled by SRAM configuration bits—taking up roughly 70%–80% of total FPGA silicon area so virtually any block can reach any neighbor.
      </TechnicalNote>
    </section>
  );
};
