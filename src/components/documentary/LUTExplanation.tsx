import React from 'react';
import { ArrowRight } from 'lucide-react';
import { generateLutTruthTable } from '../../fpga/logic';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, TechnicalNote } from './EditorialPrimitives';

const ANIM_STEPS = [
  '1. Input signals A and B arrive at the logic block.',
  '2. Together, A and B form a 2-bit address (00, 01, 10, or 11).',
  '3. The chip looks up the matching memory slot.',
  '4. The bit stored inside that slot becomes Output Y.',
];

export const LUTExplanation: React.FC = () => {
  const {
    state,
    sceneModel,
    lastLutSummary,
    toggleLutBit,
    setLutPreset,
    setLutAnimStep,
    setInput,
  } = useDocumentary();

  const rows = generateLutTruthTable(state.lutConfiguration);

  return (
    <section
      id="chapter-04"
      data-chapter-section="4"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="04"
        label="THE LUT"
        title="How does one tiny block act like any gate?"
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          An FPGA does not contain fixed AND, OR, or XOR gates soldered into place. Instead, each logic block holds a <strong className="font-semibold">Lookup Table (LUT)</strong>.
        </p>
        <p>
          Imagine a small table containing the answer for every possible combination of inputs. With two inputs (<span className="font-mono">A</span> and <span className="font-mono">B</span>), there are only four possible combinations: <span className="font-mono">00</span>, <span className="font-mono">01</span>, <span className="font-mono">10</span>, and <span className="font-mono">11</span>.
        </p>
        <p className="text-[#4A504B]">
          Rather than building a special gate, the chip stores four tiny memory bits—one answer for each row.
        </p>
      </div>

      {/* Numbered 4-Step Lookup Sequence */}
      <div className="mt-7 max-w-xl border-y border-[#D8D5CC] py-5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-xs font-medium text-[#686D67]">HOW A LOOKUP WORKS</p>
          <button
            type="button"
            onClick={() => setLutAnimStep((state.lutAnimStep + 1) % 4)}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#2B6286] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Step {state.lutAnimStep + 1}/4</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
        <ol className="mt-3 space-y-1.5 text-sm">
          {ANIM_STEPS.map((txt, idx) => (
            <li
              key={txt}
              onClick={() => setLutAnimStep(idx)}
              className={`cursor-pointer rounded px-2.5 py-1.5 transition-colors ${
                state.lutAnimStep === idx
                  ? 'bg-[#17221F] font-medium text-[#F4F2EC]'
                  : 'text-[#686D67] hover:text-[#202522]'
              }`}
            >
              {txt}
            </li>
          ))}
        </ol>
      </div>

      {/* One Guided Interaction: Edit the 4 Stored Memory Bits */}
      <div className="mt-8 max-w-xl rounded border border-[#D8D5CC] bg-[#ECEAE2] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold text-[#946218]">EDIT MEMORY BITS</p>
            <p className="mt-0.5 text-sm font-medium text-[#202522]">
              Let&rsquo;s change what the chip remembers.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLutPreset('AND')}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                state.lutConfiguration.join('') === '0001'
                  ? 'border-[#17221F] bg-[#17221F] text-[#F4F2EC]'
                  : 'border-[#C6CBC3] bg-[#F4F2EC] text-[#202522]'
              }`}
            >
              Reset AND
            </button>
            <button
              type="button"
              onClick={() => setLutPreset('XOR')}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                state.lutConfiguration.join('') === '0110'
                  ? 'border-[#17221F] bg-[#17221F] text-[#F4F2EC]'
                  : 'border-[#C6CBC3] bg-[#F4F2EC] text-[#202522]'
              }`}
            >
              Try XOR
            </button>
          </div>
        </div>

        {/* 4 Simple ON/OFF Switches for Stored Configuration Bits */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {rows.map((row) => {
            const isSelected = row.index === sceneModel.activeAddressIndex;
            const isOn = row.out === 1;
            return (
              <button
                key={row.address}
                type="button"
                aria-pressed={isOn}
                onClick={() => toggleLutBit(row.index as 0 | 1 | 2 | 3)}
                className={`rounded border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#347D62] ${
                  isSelected
                    ? 'border-[#347D62] bg-[#17221F] text-[#F4F2EC]'
                    : 'border-[#C6CBC3] bg-[#F4F2EC] text-[#202522] hover:border-[#686D67]'
                }`}
              >
                <div className="font-mono text-[10px] opacity-75">Slot {row.address}</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-lg font-semibold tabular-nums">{row.out}</span>
                  <span
                    className={`font-mono text-[10px] font-medium ${
                      isOn ? 'text-[#347D62]' : 'text-[#686D67]'
                    }`}
                  >
                    {isOn ? 'ON' : 'OFF'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Synchronized Truth Table */}
        <div className="mt-4 overflow-hidden rounded border border-[#C6CBC3] bg-[#F4F2EC]">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead className="border-b border-[#D8D5CC] bg-[#E6E3DA] text-[#686D67]">
              <tr>
                <th className="px-3 py-2 font-medium">A</th>
                <th className="px-3 py-2 font-medium">B</th>
                <th className="px-3 py-2 font-medium">Address</th>
                <th className="px-3 py-2 font-medium">Output Y</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E1D8]">
              {rows.map((row) => {
                const isSelected = row.index === sceneModel.activeAddressIndex;
                return (
                  <tr
                    key={row.address}
                    onClick={() => {
                      setInput('A', row.a);
                      setInput('B', row.b);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#347D62]/15 font-semibold text-[#202522]' : 'text-[#4A504B] hover:bg-[#ECE9DF]'
                    }`}
                  >
                    <td className="px-3 py-2">{row.a}</td>
                    <td className="px-3 py-2">{row.b}</td>
                    <td className="px-3 py-2">{row.address}</td>
                    <td className="px-3 py-2">
                      {row.out} {isSelected ? '← active input' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p data-testid="ch4-lut-explanation" className="mt-3 text-sm leading-relaxed text-[#202522]">
          <strong className="font-mono text-xs text-[#28644E]">{sceneModel.lutFunctionName}:</strong>{' '}
          {lastLutSummary}
        </p>
      </div>

      <TechnicalNote title="Why real FPGAs use 4-input or 6-input LUTs">
        Modern FPGAs typically use 4-input (16 memory cells) or 6-input (64 memory cells) SRAM lookup tables paired with a fast multiplexer tree. Every combination of inputs acts like a memory address, so any Boolean logic function settles in one tiny lookup delay.
      </TechnicalNote>
    </section>
  );
};
