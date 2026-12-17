import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, SkipForward } from 'lucide-react';
import { synthesizeVerilog } from '../../fpga/hdl';
import { serializeFabricToBitstream } from '../../fpga/bitstream';
import { useDocumentary } from '../../context/DocumentaryContext';
import { ChapterHeader, TechnicalNote } from './EditorialPrimitives';

const XOR_VERILOG = `module xor_circuit(
  input wire a,
  input wire b,
  output wire y
);
  assign y = a ^ b;
endmodule`;

const PIPELINE_STAGES: {
  id: string;
  title: string;
  plain: string;
  artifact: string;
}[] = [
  {
    id: 'verilog',
    title: '1. Verilog',
    plain: 'An engineer writes a short description of what the circuit should do—not how to build it.',
    artifact: 'assign y = a ^ b;',
  },
  {
    id: 'synthesis',
    title: '2. Synthesis',
    plain: 'Software reads the text and translates it into a network of abstract logic gates.',
    artifact: 'y = XOR(a, b)',
  },
  {
    id: 'mapping',
    title: '3. Logic mapping',
    plain: 'Each gate is converted into Lookup Table memory values that match its truth table.',
    artifact: 'LUT2 bits = [0, 1, 1, 0]',
  },
  {
    id: 'placement',
    title: '4. Placement',
    plain: 'The tool chooses which specific Logic Blocks and I/O pins on the chip will hold each piece.',
    artifact: 'IN_A(R2C0), LUT(R2C3), OUT_Y(R2C7)',
  },
  {
    id: 'routing',
    title: '5. Routing',
    plain: 'The tool finds clear metal tracks and picks which switch-matrix intersections must close.',
    artifact: '3 signal nets across routing grid',
  },
  {
    id: 'bitstream',
    title: '6. Bitstream generation',
    plain: 'All LUT bits and switch settings are packed into one long sequence of 0s and 1s.',
    artifact: 'Binary configuration file',
  },
  {
    id: 'config',
    title: '7. FPGA configuration',
    plain: 'That binary bitstream loads into the FPGA—rewiring the physical silicon in milliseconds.',
    artifact: 'Chip operating as XOR hardware',
  },
];

export const HDLExplanation: React.FC = () => {
  const { state, setHdlStage } = useDocumentary();
  const [playing, setPlaying] = useState(false);

  // Use real pure synthesis & bitstream engine for authentic metrics without exposing an IDE
  const realInfo = useMemo(() => {
    const res = synthesizeVerilog(XOR_VERILOG);
    if (!res.ok) return null;
    const bs = serializeFabricToBitstream(res.fabric);
    return {
      lutCount: res.report.lutCount,
      routeCount: res.report.routingResources,
      bitCount: bs.totalBits,
      sampleBits: bs.bitString.slice(0, 32),
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (state.hdlStage >= PIPELINE_STAGES.length - 1) {
        setPlaying(false);
      } else {
        setHdlStage(state.hdlStage + 1);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [playing, state.hdlStage, setHdlStage]);

  const currentStage = PIPELINE_STAGES[state.hdlStage] ?? PIPELINE_STAGES[0];

  return (
    <section
      id="chapter-08"
      data-chapter-section="8"
      className="scroll-mt-16 border-b border-[#D8D5CC] py-16 md:py-24"
    >
      <ChapterHeader
        number="08"
        label="VERILOG TO SILICON"
        title="Where did the configuration come from?"
      />

      <div className="mt-6 max-w-xl space-y-4 text-base leading-[1.7] text-[#202522]">
        <p>
          In real projects, engineers do not flip thousands of memory bits by hand. Instead, they describe the circuit they want using a hardware description language such as <strong className="font-semibold">Verilog</strong>.
        </p>
      </div>

      {/* Focused Single-Line Verilog Illustration */}
      <div className="mt-6 max-w-xl rounded border border-[#2A3A35] bg-[#17221F] p-5 text-[#F4F2EC]">
        <div className="font-mono text-[11px] text-[#C6CBC3]">EXAMPLE VERILOG LINE</div>
        <pre className="mt-2 font-mono text-base font-medium text-[#D79A42]">
          <code>assign y = a ^ b;</code>
        </pre>
        <p className="mt-2 text-xs leading-relaxed text-[#C6CBC3]">
          In plain English: &ldquo;Make output <span className="font-mono text-[#F4F2EC]">y</span> equal to <span className="font-mono text-[#F4F2EC]">a XOR b</span> continuously in hardware.&rdquo;
        </p>
      </div>

      {/* 7-Stage Pipeline Animation */}
      <div className="mt-8 max-w-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs font-medium text-[#686D67]">
            FROM TEXT TO SILICON ({state.hdlStage + 1} / 7)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!playing && state.hdlStage >= 6) setHdlStage(0);
                setPlaying((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[#17221F] px-3 py-1.5 font-mono text-[11px] font-medium text-[#F4F2EC] hover:bg-[#347D62] whitespace-nowrap shrink-0"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{playing ? 'Pause' : 'Play Pipeline'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setHdlStage((state.hdlStage + 1) % PIPELINE_STAGES.length);
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#C6CBC3] bg-white/70 px-3 py-1.5 font-mono text-[11px] text-[#202522] hover:border-[#686D67] whitespace-nowrap shrink-0"
            >
              <SkipForward className="h-3 w-3" />
              <span>Next Stage</span>
            </button>
          </div>
        </div>

        <ol className="mt-4 space-y-2">
          {PIPELINE_STAGES.map((stage, idx) => {
            const active = idx === state.hdlStage;
            return (
              <li key={stage.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setHdlStage(idx);
                  }}
                  className={`flex w-full items-baseline justify-between gap-4 rounded border px-4 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#17221F] bg-[#17221F] text-[#F4F2EC]'
                      : 'border-[#D8D5CC] bg-white/50 text-[#202522] hover:border-[#686D67]'
                  }`}
                >
                  <span className="font-mono text-xs font-medium">{stage.title}</span>
                  <span
                    className={`font-mono text-[11px] truncate ${
                      active ? 'text-[#D79A42]' : 'text-[#686D67]'
                    }`}
                  >
                    {stage.artifact}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 border-t border-[#D8D5CC] pt-4 text-sm leading-relaxed text-[#202522]">
          <strong className="font-medium">{currentStage.title}:</strong> {currentStage.plain}
          {realInfo && state.hdlStage >= 5 && (
            <div className="mt-2 font-mono text-xs text-[#686D67] tabular-nums">
              Generated bitstream preview: {realInfo.sampleBits}... ({realInfo.bitCount} bits for {realInfo.lutCount} LUT &amp; {realInfo.routeCount} routes)
            </div>
          )}
        </div>
      </div>

      <TechnicalNote title="How Verilog differs from normal software">
        Languages like Python or C++ give step-by-step instructions to a single processor. Hardware description languages like Verilog describe parallel physical connections—so every <span className="font-mono">assign</span> statement becomes its own dedicated circuit operating simultaneously.
      </TechnicalNote>
    </section>
  );
};
