import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { serializeFabricToBitstream } from '../../fpga/bitstream';
import { synthesizeVerilog } from '../../fpga/hdl';
import { AnimationControls, GoDeeperPanel } from '../explainer/ExplainerPrimitives';

const EXAMPLE_VERILOG = `module logic_example(
    input wire a,
    input wire b,
    output wire y
);
    assign y = a ^ b;
endmodule`;

interface PipelineStageDoc {
  id: string;
  label: string;
  heading: string;
  plainExplanation: string;
  advancedDetails: string;
}

const PIPELINE_STAGES: PipelineStageDoc[] = [
  {
    id: 'hdl',
    label: 'HDL',
    heading: '1. Hardware Description Language (Verilog)',
    plainExplanation:
      'Engineers describe hardware behavior in text using a Hardware Description Language like Verilog. Here, assign y = a ^ b specifies that output y is the exclusive-OR of wires a and b—not sequential software instructions, but a circuit specification.',
    advancedDetails:
      'Unlike procedural C or Python, continuous assignments (`assign`) describe concurrent hardware dataflow. The parser builds an Abstract Syntax Tree (AST) identifying ports (`a`, `b`, `y`) and Boolean operators (`^`).',
  },
  {
    id: 'synthesis',
    label: 'Synthesis',
    heading: '2. Logic Synthesis',
    plainExplanation:
      'Synthesis reads the Verilog text, checks port widths and signal types, and translates the code into an abstract Boolean network—here, a single 2-input XOR operation connecting inputs a and b to output y.',
    advancedDetails:
      'During RTL elaboration and logic optimization, synthesis performs constant propagation, dead-code elimination, and Boolean minimization (algebraic factoring or And-Inverter Graph rewriting) independent of target chip geometry.',
  },
  {
    id: 'mapping',
    label: 'Tech Mapping',
    heading: '3. Technology Mapping (to LUTs)',
    plainExplanation:
      'An FPGA does not contain standalone XOR gates. Technology mapping packs our XOR operation into one 2-input Lookup Table by filling its 4 memory slots with the XOR truth table: [0, 1, 1, 0].',
    advancedDetails:
      'K-feasible cut enumeration covers the Boolean DAG using the target FPGA’s native K-input LUT primitives (and optional D Flip-Flops if `always @(posedge clk)` registers are present), computing exact SRAM initialization masks.',
  },
  {
    id: 'placement',
    label: 'Placement',
    heading: '4. Placement onto Physical Coordinates',
    plainExplanation:
      'Placement decides exactly where on the silicon grid each resource will live: inputs a and b are assigned to left-edge I/O pads, the XOR LUT sits inside a central CLB, and output y is placed on a right-edge I/O pad.',
    advancedDetails:
      'Analytical and simulated-annealing placers minimize estimated wirelength (Half-Perimeter Wirelength) and balance routing congestion while obeying timing constraints and I/O bank pinout locks.',
  },
  {
    id: 'routing',
    label: 'Routing',
    heading: '5. Programmable Routing',
    plainExplanation:
      'The router finds conflict-free copper tracks and switch-matrix junctions across the chip to wire I/O pad a and I/O pad b into the XOR CLB, then carries the CLB’s output to I/O pad y.',
    advancedDetails:
      'Negotiated-congestion algorithms (such as PathFinder) assign discrete track segments and switch-box multiplexer settings so no two nets share the same physical wire segment simultaneously.',
  },
  {
    id: 'bitstream',
    label: 'Bitstream',
    heading: '6. Bitstream Generation',
    plainExplanation:
      'Every decision—the [0, 1, 1, 0] LUT bits, I/O pad directions, and switch-matrix closures—is packed into a single stream of configuration 1s and 0s ready to send to the chip.',
    advancedDetails:
      'In real vendor toolchains, the bitstream formats configuration frames with synchronization headers, address commands, per-frame LUT/routing SRAM words, and CRC integrity checks. Shown here is our educational simulator’s serialized frame.',
  },
  {
    id: 'configuration',
    label: 'Configuration',
    heading: '7. Device Configuration',
    plainExplanation:
      'Loading the configuration bits writes them into the FPGA’s internal configuration memory. Instantly, the blank grid becomes a real hardware XOR circuit responding at electrical signal speed.',
    advancedDetails:
      'Once configuration completes (`DONE` pin asserted in hardware), global set/reset releases the I/O buffers and Flip-Flops, and the synthesized digital circuit begins synchronous or combinational operation.',
  },
];

export const Chapter07VerilogToHardware: React.FC = () => {
  const [stageIdx, setStageIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const synthResult = useMemo(() => synthesizeVerilog(EXAMPLE_VERILOG), []);
  const bitstream = useMemo(
    () => (synthResult.ok ? serializeFabricToBitstream(synthResult.fabric) : null),
    [synthResult],
  );

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStageIdx((prev) => {
        if (prev + 1 >= PIPELINE_STAGES.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentStage = PIPELINE_STAGES[stageIdx];

  return (
    <section
      id="chapter-07"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 07 · From Verilog to Hardware</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            How does code become a physical circuit?
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Engineers rarely flip thousands of LUT and switch-matrix bits by hand. Instead, they write a hardware description—and a seven-stage compiler pipeline transforms that code into configuration data for the FPGA.
          </p>
        </div>

        {/* 7-Stage Pipeline Stepper */}
        <div
          className="mt-8 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0B0F17] p-3"
          role="tablist"
          aria-label="Verilog to Hardware pipeline stages"
        >
          {PIPELINE_STAGES.map((st, idx) => {
            const active = idx === stageIdx;
            const visited = idx < stageIdx;
            return (
              <React.Fragment key={st.id}>
                <button
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStageIdx(idx);
                  }}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : visited
                        ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                        : 'border border-slate-800 bg-[#06080D] text-slate-400 hover:text-white'
                  }`}
                >
                  {idx + 1}. {st.label}
                </button>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Stage Visual + Plain & Advanced Explanation */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Stage-Specific Visual Diagram */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between font-mono text-xs text-slate-400">
              <span>Stage {stageIdx + 1} Visualization</span>
              <span className="text-sky-300">{currentStage.label}</span>
            </div>

            {stageIdx === 0 && (
              <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#06080D] p-5 font-mono text-xs leading-relaxed text-sky-100">
                <code>{EXAMPLE_VERILOG}</code>
              </pre>
            )}

            {stageIdx === 1 && (
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
                <svg viewBox="0 0 420 180" className="w-full select-none">
                  <rect x={24} y={32} width={76} height={38} rx={6} fill="#0F172A" stroke="#38BDF8" />
                  <text x={62} y={55} textAnchor="middle" className="fill-sky-200 font-mono text-xs">port a</text>
                  <rect x={24} y={110} width={76} height={38} rx={6} fill="#0F172A" stroke="#38BDF8" />
                  <text x={62} y={133} textAnchor="middle" className="fill-sky-200 font-mono text-xs">port b</text>

                  <line x1={100} y1={51} x2={168} y2={78} stroke="#38BDF8" strokeWidth={2} />
                  <line x1={100} y1={129} x2={168} y2={102} stroke="#38BDF8" strokeWidth={2} />

                  <rect x={168} y={60} width={104} height={60} rx={10} fill="#064E3B" stroke="#10B981" strokeWidth={2} />
                  <text x={220} y={87} textAnchor="middle" className="fill-emerald-200 font-mono text-xs font-bold">XOR</text>
                  <text x={220} y={105} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">a ^ b</text>

                  <line x1={272} y1={90} x2={324} y2={90} stroke="#10B981" strokeWidth={2.5} />
                  <rect x={324} y={70} width={76} height={40} rx={6} fill="#064E3B" stroke="#10B981" />
                  <text x={362} y={94} textAnchor="middle" className="fill-white font-mono text-xs font-bold">out y</text>
                </svg>
              </div>
            )}

            {stageIdx === 2 && (
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-5">
                <div className="font-mono text-xs text-amber-300">
                  Mapped Primitive: 1 × LUT2 (SRAM Truth Table)
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 font-mono text-xs">
                  {[
                    { addr: '00', val: 0 },
                    { addr: '01', val: 1 },
                    { addr: '10', val: 1 },
                    { addr: '11', val: 0 },
                  ].map((cell) => (
                    <div
                      key={cell.addr}
                      className="rounded-lg border border-amber-500/40 bg-amber-950/30 py-3 text-center"
                    >
                      <div className="text-[10px] text-slate-400">Addr {cell.addr}</div>
                      <div className="mt-1 text-base font-bold text-amber-200">{cell.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(stageIdx === 3 || stageIdx === 4 || stageIdx === 6) && (
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
                <svg viewBox="0 0 420 200" className="w-full select-none">
                  {/* Subtle 4x3 fabric grid */}
                  {Array.from({ length: 3 }).map((_, r) =>
                    Array.from({ length: 4 }).map((__, c) => (
                      <rect
                        key={`p-${r}-${c}`}
                        x={36 + c * 92}
                        y={22 + r * 58}
                        width={68}
                        height={40}
                        rx={6}
                        fill="#0B0F17"
                        stroke="#1E293B"
                      />
                    )),
                  )}

                  {/* Routes shown from Stage 5 (index 4) onward */}
                  {stageIdx >= 4 && (
                    <g>
                      <path d="M 104 42 L 170 42 L 170 86 L 220 86" fill="none" stroke="#38BDF8" strokeWidth={2.6} />
                      <path d="M 104 158 L 170 158 L 170 106 L 220 106" fill="none" stroke="#38BDF8" strokeWidth={2.6} />
                      <path d="M 288 100 L 312 100" fill="none" stroke="#10B981" strokeWidth={2.6} />
                    </g>
                  )}

                  {/* Placed I/O A, B, Y and XOR CLB */}
                  <rect x={36} y={22} width={68} height={40} rx={6} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                  <text x={70} y={46} textAnchor="middle" className="fill-emerald-200 font-mono text-[10px]">IN_A (C0)</text>

                  <rect x={36} y={138} width={68} height={40} rx={6} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                  <text x={70} y={162} textAnchor="middle" className="fill-emerald-200 font-mono text-[10px]">IN_B (C0)</text>

                  <rect x={220} y={80} width={68} height={40} rx={6} fill="#064E3B" stroke={stageIdx === 6 ? '#10B981' : '#F59E0B'} strokeWidth={2} />
                  <text x={254} y={98} textAnchor="middle" className="fill-white font-mono text-[9.5px] font-bold">LUT_XOR</text>
                  <text x={254} y={111} textAnchor="middle" className="fill-amber-300 font-mono text-[8.5px]">0110</text>

                  <rect x={312} y={80} width={68} height={40} rx={6} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                  <text x={346} y={104} textAnchor="middle" className="fill-emerald-200 font-mono text-[10px]">OUT_Y (C7)</text>
                </svg>
              </div>
            )}

            {stageIdx === 5 && bitstream && (
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4 font-mono text-xs">
                <div className="flex items-center justify-between text-amber-300">
                  <span>Conceptual Bitstream ({bitstream.totalBits} bits)</span>
                  <span className="text-slate-400">1 LUT · 3 Routes</span>
                </div>
                <div className="mt-3 break-all rounded-lg border border-slate-800 bg-[#0B0F17] p-3 text-[11px] leading-relaxed text-slate-300">
                  {bitstream.bitString}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Educational representation generated from `logic_example` placement and LUT bits [0110].
                </p>
              </div>
            )}

            <div className="mt-4">
              <AnimationControls
                isPlaying={isPlaying}
                onTogglePlay={() => {
                  if (!isPlaying && stageIdx >= PIPELINE_STAGES.length - 1) setStageIdx(0);
                  setIsPlaying((v) => !v);
                }}
                onStepForward={() => {
                  setIsPlaying(false);
                  setStageIdx((i) => (i + 1) % PIPELINE_STAGES.length);
                }}
                onReplay={() => {
                  setStageIdx(0);
                  setIsPlaying(true);
                }}
                currentStep={stageIdx}
                totalSteps={PIPELINE_STAGES.length}
                stepLabel={currentStage.label}
              />
            </div>
          </div>

          {/* Right: Accessible Explanation + Optional Advanced Details */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-6 lg:col-span-6">
            <div className="font-mono text-xs text-amber-400">
              Stage {stageIdx + 1} of {PIPELINE_STAGES.length} · {currentStage.label}
            </div>
            <h3 className="mt-2 font-display text-2xl font-semibold text-slate-50">
              {currentStage.heading}
            </h3>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              {currentStage.plainExplanation}
            </p>

            <GoDeeperPanel label="Advanced Details" title="Compiler & Hardware Internals">
              {currentStage.advancedDetails}
            </GoDeeperPanel>
          </div>
        </div>
      </div>
    </section>
  );
};
