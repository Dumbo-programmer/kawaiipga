import React, { useEffect, useState } from 'react';
import { AnimationControls, GoDeeperPanel } from '../explainer/ExplainerPrimitives';

interface AssemblyStep {
  id: string;
  label: string;
  title: string;
  plainSummary: string;
  technicalSummary: string;
}

const ASSEMBLY_STEPS: AssemblyStep[] = [
  {
    id: 'clb',
    label: '1. Configurable Logic',
    title: 'Blank Silicon Grid of Configurable Logic Blocks',
    plainSummary:
      'Every FPGA begins as a uniform 2D array of unconfigured logic tiles sitting idle on silicon.',
    technicalSummary:
      'Before configuration, SRAM memory cells are cleared and I/O tri-state buffers remain high-impedance so no contention occurs.',
  },
  {
    id: 'lut',
    label: '2. LUT Configuration',
    title: 'Lookup Tables Receive Truth-Table Bits',
    plainSummary:
      'Four memory bits per 2-input LUT turn blank tiles into specific Boolean functions like XOR and AND.',
    technicalSummary:
      'LUT SRAM words initialize multiplexer input lines so combinational evaluations settle within a single LUT propagation delay.',
  },
  {
    id: 'ff',
    label: '3. Flip-Flops',
    title: 'Storage Flip-Flops Lock Timing Across Stages',
    plainSummary:
      'Flip-Flops paired with LUTs synchronize outputs to the global clock edge so multi-stage circuits stay aligned.',
    technicalSummary:
      'Rising-edge-triggered registers capture LUT outputs cleanly on clock ticks, isolating combinational path delays.',
  },
  {
    id: 'routing',
    label: '4. Programmable Routing',
    title: 'Switch Matrices Connect Logic Across Channels',
    plainSummary:
      'Electronic switch matrices close paths along horizontal and vertical metal tracks so logic blocks exchange signals.',
    technicalSummary:
      'SRAM-controlled pass transistors and routing multiplexers form deterministic point-to-point and fan-out nets without altering physical wires.',
  },
  {
    id: 'bitstream',
    label: '5. Configuration Data',
    title: 'A Single Bitstream Drives Every Choice',
    plainSummary:
      'One stream of configuration bits programs the LUTs, Flip-Flops, switch matrices, and I/O pads together.',
    technicalSummary:
      'Frame-addressed configuration registers distribute SRAM values across logic columns and routing columns simultaneously.',
  },
  {
    id: 'complete',
    label: '6. Functioning Circuit',
    title: 'Complete Configured FPGA Operating in Hardware',
    plainSummary:
      'Zooming out reveals the complete chip: inputs enter perimeter I/O pads, flow through active LUTs and Flip-Flops in parallel, and drive outputs in real time.',
    technicalSummary:
      'The entire hardware architecture is now active in parallel silicon—ready to be reconfigured again whenever a new bitstream is loaded.',
  },
];

export const Chapter09PutItTogether: React.FC<{ onOpenAdvancedLab: () => void }> = ({
  onOpenAdvancedLab,
}) => {
  const [stepIdx, setStepIdx] = useState(5);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= ASSEMBLY_STEPS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2300);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const current = ASSEMBLY_STEPS[stepIdx];
  // Gradually zoom out viewBox as layers assemble until full chip is visible at Step 6
  const zoomedOut = stepIdx >= 5;
  const viewBox = zoomedOut ? '0 0 640 360' : '60 35 520 290';

  return (
    <section
      id="chapter-09"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 09 · Put It All Together</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            You now know how the hardware changes.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Watch the layers assemble one by one from blank silicon into a complete working digital circuit—or click any component below to review its role.
          </p>
        </div>

        {/* Cumulative Assembly Stage + Interactive Component Recap */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Cumulative Visual Assembly */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-5 lg:col-span-7">
            <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
              <svg
                viewBox={viewBox}
                className="w-full select-none transition-all duration-500"
                aria-label="Cumulative FPGA assembly animation"
              >
                {/* Complete FPGA Package & I/O Ring (revealed prominently as camera zooms out) */}
                <g opacity={zoomedOut ? 1 : 0.35}>
                  <rect x={28} y={20} width={584} height={320} rx={16} fill="#090D16" stroke="#334155" strokeWidth={2} />
                  {[130, 260, 390, 510].map((cx) => (
                    <g key={`cap-io-${cx}`}>
                      <rect x={cx - 24} y={28} width={48} height={16} rx={3} fill={zoomedOut ? '#082F49' : '#1E293B'} stroke="#38BDF8" />
                      <rect x={cx - 24} y={316} width={48} height={16} rx={3} fill={zoomedOut ? '#082F49' : '#1E293B'} stroke="#38BDF8" />
                    </g>
                  ))}
                  <text x={320} y={352} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">
                    {zoomedOut ? 'COMPLETE RECONFIGURED FPGA PACKAGE' : 'INTERNAL DIE FABRIC'}
                  </text>
                </g>

                {/* Step 5: Configuration Stream Header */}
                {stepIdx >= 4 && (
                  <g>
                    <rect x={110} y={54} width={420} height={22} rx={5} fill="#451A03" stroke="#F59E0B" />
                    <text x={320} y={69} textAnchor="middle" className="fill-amber-200 font-mono text-[9.5px]">
                      CONFIGURATION BITSTREAM APPLIED → 0110 0001 1011 0100
                    </text>
                  </g>
                )}

                {/* Step 4 & 6: Programmable Routing & Signal Flow */}
                {stepIdx >= 3 && (
                  <g>
                    <path
                      d="M 185 135 L 285 135 L 285 215 L 445 215"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth={2.8}
                    />
                    <path d="M 185 215 L 285 215" fill="none" stroke="#38BDF8" strokeWidth={2.8} />
                    <circle cx={285} cy={135} r={7} fill="#451A03" stroke="#F59E0B" strokeWidth={1.6} />
                    <circle cx={285} cy={215} r={7} fill="#451A03" stroke="#F59E0B" strokeWidth={1.6} />
                    {stepIdx >= 5 && (
                      <circle r={4.5} fill="#7DD3FC">
                        <animateMotion
                          dur="1.6s"
                          repeatCount="indefinite"
                          path="M 185 135 L 285 135 L 285 215 L 445 215"
                        />
                      </circle>
                    )}
                  </g>
                )}

                {/* Step 1+: Configurable Logic Tiles */}
                {[
                  { x: 105, y: 105, name: 'CLB_A', lut: '0110' },
                  { x: 105, y: 190, name: 'CLB_B', lut: '0001' },
                  { x: 350, y: 105, name: 'CLB_C', lut: '0111' },
                  { x: 445, y: 190, name: 'CLB_OUT', lut: '0110' },
                ].map((tile) => (
                  <g key={tile.name}>
                    <rect
                      x={tile.x}
                      y={tile.y}
                      width={90}
                      height={58}
                      rx={8}
                      fill={stepIdx >= 1 ? '#064E3B' : '#0F172A'}
                      stroke={stepIdx >= 1 ? '#10B981' : '#334155'}
                      strokeWidth={1.8}
                    />
                    <text x={tile.x + 45} y={tile.y + 17} textAnchor="middle" className="fill-slate-200 font-mono text-[9.5px] font-bold">
                      {tile.name}
                    </text>

                    {/* Step 2: LUT bits */}
                    <rect
                      x={tile.x + 8}
                      y={tile.y + 24}
                      width={36}
                      height={24}
                      rx={4}
                      fill={stepIdx >= 1 ? '#059669' : '#1E293B'}
                      stroke={stepIdx >= 1 ? '#F59E0B' : '#334155'}
                    />
                    <text x={tile.x + 26} y={tile.y + 40} textAnchor="middle" className="fill-white font-mono text-[8.5px]">
                      {stepIdx >= 1 ? tile.lut : 'LUT'}
                    </text>

                    {/* Step 3: Flip-Flop */}
                    <rect
                      x={tile.x + 50}
                      y={tile.y + 24}
                      width={32}
                      height={24}
                      rx={4}
                      fill={stepIdx >= 2 ? '#082F49' : '#1E293B'}
                      stroke={stepIdx >= 2 ? '#38BDF8' : '#334155'}
                    />
                    <text x={tile.x + 66} y={tile.y + 40} textAnchor="middle" className="fill-sky-200 font-mono text-[8.5px]">
                      {stepIdx >= 2 ? 'FF:Q' : 'FF'}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <div className="mt-4">
              <AnimationControls
                isPlaying={isPlaying}
                onTogglePlay={() => {
                  if (!isPlaying && stepIdx >= ASSEMBLY_STEPS.length - 1) setStepIdx(0);
                  setIsPlaying((v) => !v);
                }}
                onStepForward={() => {
                  setIsPlaying(false);
                  setStepIdx((i) => (i + 1) % ASSEMBLY_STEPS.length);
                }}
                onReplay={() => {
                  setStepIdx(0);
                  setIsPlaying(true);
                }}
                currentStep={stepIdx}
                totalSteps={ASSEMBLY_STEPS.length}
                stepLabel={current.label}
              />
            </div>
          </div>

          {/* Right: Interactive Component Recap + Closing Statement */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
              <div className="font-mono text-xs text-slate-400">
                Interactive Component Recap (Click to highlight &amp; inspect)
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ASSEMBLY_STEPS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(idx);
                    }}
                    className={`rounded-lg border px-3 py-2 text-left font-mono text-xs transition-colors ${
                      idx === stepIdx
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-200 font-semibold'
                        : 'border-slate-800 bg-[#06080D] text-slate-400 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4">
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  {current.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {current.plainSummary}
                </p>
                <GoDeeperPanel title="Architecture Recap">
                  {current.technicalSummary}
                </GoDeeperPanel>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/40 bg-[#0B0F17] p-6">
              <blockquote className="font-display text-2xl font-semibold leading-snug text-slate-50">
                &ldquo;The chip didn&rsquo;t change.{' '}
                <br />
                <span className="text-amber-400">Its configuration did.</span>&rdquo;
              </blockquote>
              <p className="mt-3 text-sm text-slate-300">
                Ready to experiment on your own? Open the optional Advanced Laboratory below to explore the 3D FPGA die, wire your own 8×8 circuits, edit Verilog, or solve design challenges.
              </p>
              <button
                type="button"
                onClick={onOpenAdvancedLab}
                className="mt-4 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
              >
                Open Advanced Laboratory ↓
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
