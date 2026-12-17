import React, { useEffect, useState } from 'react';
import {
  AnimationControls,
  ArchitectureOverviewStrip,
  GoDeeperPanel,
  type ArchComponentId,
} from '../explainer/ExplainerPrimitives';

interface ArchComponentSpec {
  id: ArchComponentId;
  order: string;
  name: string;
  roleColor: 'emerald' | 'sky' | 'amber';
  plainPurpose: string;
  technicalFunction: string;
  connections: string;
}

const ARCH_COMPONENTS: ArchComponentSpec[] = [
  {
    id: 'clb',
    order: '01',
    name: 'Configurable Logic Block (CLB)',
    roleColor: 'emerald',
    plainPurpose:
      'A configurable logic block is a basic region of programmable logic inside an FPGA. It contains resources that can be configured to perform digital operations—arranged in a repeating 2D grid across the die.',
    technicalFunction:
      'Each CLB (also called a Logic Array Block or Slice depending on vendor architecture) groups one or more Lookup Tables, storage Flip-Flops, and local multiplexers. Exact CLB composition varies between FPGA families.',
    connections:
      'Receives operands from neighboring routing channels through local switch connections and feeds its result back out into the interconnect fabric.',
  },
  {
    id: 'lut',
    order: '02',
    name: 'Lookup Table (LUT)',
    roleColor: 'emerald',
    plainPurpose:
      'Inside each CLB, the Lookup Table decides what Boolean logic operation to compute. Rather than hardwiring an AND or XOR gate, it stores the output values of a truth table inside tiny memory cells.',
    technicalFunction:
      'A K-input LUT stores 2^K SRAM configuration bits and uses a multiplexer network addressed by its input signals to output any arbitrary Boolean function of K variables in one propagation delay.',
    connections:
      'Sits at the combinational core of each CLB; its output can leave the CLB directly or pass into the adjacent Flip-Flop.',
  },
  {
    id: 'ff',
    order: '03',
    name: 'Flip-Flop (Storage Register)',
    roleColor: 'emerald',
    plainPurpose:
      'Also inside the CLB, the Flip-Flop acts as a 1-bit memory cell. It holds its stored value steady until a rising clock pulse tells it to capture a new bit—allowing the FPGA to remember state across time.',
    technicalFunction:
      'An edge-triggered D Flip-Flop samples the LUT output (or direct input) strictly on the active clock edge, preventing combinational glitches from rippling downstream and enabling synchronous pipelines.',
    connections:
      'Pairs directly after the LUT inside the CLB and listens to the dedicated global Clock Distribution network.',
  },
  {
    id: 'interconnect',
    order: '04',
    name: 'Programmable Interconnect',
    roleColor: 'sky',
    plainPurpose:
      'These horizontal and vertical copper wiring channels form the highway system between logic blocks. Over 80% of an FPGA chip’s area is devoted to interconnect so signals can travel anywhere on the die.',
    technicalFunction:
      'Segmented horizontal and vertical metal tracks run in structured grids around every CLB, offering short local hops as well as longer span wires for low-delay cross-chip signaling.',
    connections:
      'Carries signals between CLB pins, I/O pads, and Switch Matrices across the chip.',
  },
  {
    id: 'switch_matrix',
    order: '05',
    name: 'Switch Matrix',
    roleColor: 'amber',
    plainPurpose:
      'Placed at the intersections of horizontal and vertical wiring tracks, a Switch Matrix acts like a programmable railway junction—turning electronic intersections on or off to steer signals onto new paths.',
    technicalFunction:
      'Arrays of SRAM-controlled pass transistors and directional multiplexers connect orthogonal routing segments without physically moving any wires.',
    connections:
      'Bridges horizontal routing channels, vertical routing channels, and nearby CLB input/output ports.',
  },
  {
    id: 'io',
    order: '06',
    name: 'Input / Output (I/O) Blocks',
    roleColor: 'sky',
    plainPurpose:
      'Ringed around the outer perimeter of the silicon die, I/O Blocks connect the microscopic internal FPGA fabric to the physical pins on the chip package—so sensors, memory, and screens can talk to your circuit.',
    technicalFunction:
      'Programmable I/O buffers configure pin direction (input, output, or bidirectional tri-state), voltage standards (e.g., LVCMOS, LVDS), and optional edge registers.',
    connections:
      'Feeds external signals into edge routing channels and drives processed internal signals out through chip pads.',
  },
  {
    id: 'clock',
    order: '07',
    name: 'Clock Distribution Network',
    roleColor: 'amber',
    plainPurpose:
      'A specialized high-speed tree of balanced metal lines delivers the exact same heartbeat clock tick to every Flip-Flop across the chip at nearly the exact same instant.',
    technicalFunction:
      'Low-skew H-tree clock buffers and phase-locked loops (PLLs) distribute synchronous clock edges across global regions so thousands of registers capture data in lockstep.',
    connections:
      'Connects dedicated clock input pins directly to the CLK port of every Flip-Flop inside every CLB.',
  },
];

export const Chapter02Architecture: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeSpec = ARCH_COMPONENTS[activeIndex];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev + 1 >= ARCH_COMPONENTS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const isFocus = (id: ArchComponentId) => activeSpec.id === id;
  const dimClass = (id: ArchComponentId) =>
    isFocus(id) ? 'opacity-100' : 'opacity-25';

  return (
    <section
      id="chapter-02"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 02 · What Is Inside the Chip?</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            Let&rsquo;s look inside.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            An FPGA is not one giant logic gate. Beneath its dark package lies a structured city of specialized hardware blocks arranged in a grid. Step through the seven core components below—one at a time—to see what each part does and how they connect.
          </p>
        </div>

        <div className="mt-6">
          <ArchitectureOverviewStrip
            active={activeSpec.id}
            caption={`Inspecting ${activeSpec.order} of 07 · ${activeSpec.name}`}
          />
        </div>

        {/* Component Selector Tabs (Progressive Reveal Order) */}
        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="FPGA architectural components">
          {ARCH_COMPONENTS.map((comp, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={comp.id}
                role="tab"
                aria-selected={selected}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIndex(idx);
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-[#0B0F17] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="mr-1.5 font-mono text-[11px] opacity-75">{comp.order}.</span>
                <span>{comp.name.split(' (')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Main Split: Highlighted Architecture Diagram + Current Component Explanation */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Labeled FPGA Silicon Architecture Diagram (highlights 1 component, dims unrelated) */}
          <div className="rounded-2xl border border-slate-800 bg-[#06080D] p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between font-mono text-xs text-slate-400">
              <span>Conceptual FPGA Die Architecture</span>
              <span className="text-amber-400">Highlighted: {activeSpec.name.split(' (')[0]}</span>
            </div>

            <svg
              viewBox="0 0 640 440"
              className="w-full select-none"
              role="img"
              aria-label={`FPGA architecture diagram highlighting ${activeSpec.name}`}
            >
              {/* Outer Die Substrate */}
              <rect
                x={20}
                y={20}
                width={600}
                height={400}
                rx={14}
                fill="#0B0F17"
                stroke="#1E293B"
                strokeWidth={1.5}
              />

              {/* 6. Perimeter I/O Blocks (Top, Bottom, Left, Right) */}
              <g className={`transition-opacity duration-300 ${dimClass('io')}`}>
                {[140, 260, 380, 500].map((cx) => (
                  <g key={`io-tb-${cx}`}>
                    <rect
                      x={cx - 30}
                      y={32}
                      width={60}
                      height={24}
                      rx={4}
                      fill={isFocus('io') ? '#082F49' : '#111827'}
                      stroke={isFocus('io') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('io') ? 2 : 1}
                    />
                    <text x={cx} y={48} textAnchor="middle" className="fill-sky-200 font-mono text-[10px]">
                      I/O PAD
                    </text>
                    <rect
                      x={cx - 30}
                      y={384}
                      width={60}
                      height={24}
                      rx={4}
                      fill={isFocus('io') ? '#082F49' : '#111827'}
                      stroke={isFocus('io') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('io') ? 2 : 1}
                    />
                    <text x={cx} y={400} textAnchor="middle" className="fill-sky-200 font-mono text-[10px]">
                      I/O PAD
                    </text>
                  </g>
                ))}
                {[130, 220, 310].map((cy) => (
                  <g key={`io-lr-${cy}`}>
                    <rect
                      x={34}
                      y={cy - 18}
                      width={34}
                      height={36}
                      rx={4}
                      fill={isFocus('io') ? '#082F49' : '#111827'}
                      stroke={isFocus('io') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('io') ? 2 : 1}
                    />
                    <text x={51} y={cy + 4} textAnchor="middle" className="fill-sky-200 font-mono text-[9px]">
                      I/O
                    </text>
                    <rect
                      x={572}
                      y={cy - 18}
                      width={34}
                      height={36}
                      rx={4}
                      fill={isFocus('io') ? '#082F49' : '#111827'}
                      stroke={isFocus('io') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('io') ? 2 : 1}
                    />
                    <text x={589} y={cy + 4} textAnchor="middle" className="fill-sky-200 font-mono text-[9px]">
                      I/O
                    </text>
                  </g>
                ))}
              </g>

              {/* 4. Programmable Interconnect Channels (Horizontal & Vertical Buses) */}
              <g className={`transition-opacity duration-300 ${dimClass('interconnect')}`}>
                {[170, 270].map((y) => (
                  <g key={`hbus-${y}`}>
                    <line
                      x1={80}
                      y1={y - 4}
                      x2={560}
                      y2={y - 4}
                      stroke={isFocus('interconnect') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('interconnect') ? 2.5 : 1.5}
                    />
                    <line
                      x1={80}
                      y1={y + 4}
                      x2={560}
                      y2={y + 4}
                      stroke={isFocus('interconnect') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('interconnect') ? 2.5 : 1.5}
                    />
                  </g>
                ))}
                {[210, 330, 450].map((x) => (
                  <g key={`vbus-${x}`}>
                    <line
                      x1={x - 4}
                      y1={66}
                      x2={x - 4}
                      y2={374}
                      stroke={isFocus('interconnect') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('interconnect') ? 2.5 : 1.5}
                    />
                    <line
                      x1={x + 4}
                      y1={66}
                      x2={x + 4}
                      y2={374}
                      stroke={isFocus('interconnect') ? '#38BDF8' : '#334155'}
                      strokeWidth={isFocus('interconnect') ? 2.5 : 1.5}
                    />
                  </g>
                ))}
              </g>

              {/* 7. Clock Distribution H-Tree Spine */}
              <g className={`transition-opacity duration-300 ${dimClass('clock')}`}>
                <path
                  d="M 54 360 L 95 360 L 95 220 L 535 220 M 150 120 L 150 320 M 270 120 L 270 320 M 390 120 L 390 320 M 510 120 L 510 320"
                  fill="none"
                  stroke={isFocus('clock') ? '#F59E0B' : '#475569'}
                  strokeWidth={isFocus('clock') ? 3 : 1.2}
                  strokeDasharray={isFocus('clock') ? undefined : '4 4'}
                />
                <rect
                  x={34}
                  y={346}
                  width={54}
                  height={24}
                  rx={4}
                  fill={isFocus('clock') ? '#451A03' : '#111827'}
                  stroke={isFocus('clock') ? '#F59E0B' : '#475569'}
                  strokeWidth={1.5}
                />
                <text x={61} y={362} textAnchor="middle" className="fill-amber-300 font-mono text-[10px]">
                  CLK IN
                </text>
              </g>

              {/* 5. Switch Matrices at Intersections */}
              <g className={`transition-opacity duration-300 ${dimClass('switch_matrix')}`}>
                {[170, 270].map((y) =>
                  [210, 330, 450].map((x) => (
                    <g key={`sw-${x}-${y}`}>
                      <rect
                        x={x - 16}
                        y={y - 16}
                        width={32}
                        height={32}
                        rx={6}
                        fill={isFocus('switch_matrix') ? '#451A03' : '#0F172A'}
                        stroke={isFocus('switch_matrix') ? '#F59E0B' : '#334155'}
                        strokeWidth={isFocus('switch_matrix') ? 2 : 1.2}
                      />
                      <line
                        x1={x - 9}
                        y1={y - 9}
                        x2={x + 9}
                        y2={y + 9}
                        stroke={isFocus('switch_matrix') ? '#FBBF24' : '#475569'}
                        strokeWidth={1.4}
                      />
                      <line
                        x1={x + 9}
                        y1={y - 9}
                        x2={x - 9}
                        y2={y + 9}
                        stroke={isFocus('switch_matrix') ? '#FBBF24' : '#475569'}
                        strokeWidth={1.4}
                      />
                    </g>
                  )),
                )}
              </g>

              {/* 1, 2, 3. 3x4 Grid of Configurable Logic Blocks (each showing LUT + FF inside) */}
              {[105, 205, 305].map((y, rIdx) =>
                [112, 232, 352, 472].map((x, cIdx) => {
                  const clbActive = isFocus('clb') || isFocus('lut') || isFocus('ff');
                  return (
                    <g
                      key={`clb-${rIdx}-${cIdx}`}
                      className={`transition-opacity duration-300 ${
                        clbActive ? 'opacity-100' : 'opacity-30'
                      }`}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={76}
                        height={44}
                        rx={6}
                        fill={isFocus('clb') ? '#064E3B' : '#0F172A'}
                        stroke={isFocus('clb') ? '#10B981' : clbActive ? '#34D399' : '#334155'}
                        strokeWidth={isFocus('clb') ? 2.2 : 1.2}
                      />
                      <text
                        x={x + 38}
                        y={y + 13}
                        textAnchor="middle"
                        className="fill-slate-300 font-mono text-[8.5px]"
                      >
                        CLB {rIdx},{cIdx}
                      </text>
                      {/* Mini LUT inside CLB */}
                      <rect
                        x={x + 8}
                        y={y + 19}
                        width={28}
                        height={18}
                        rx={3}
                        fill={isFocus('lut') ? '#059669' : '#1E293B'}
                        stroke={isFocus('lut') ? '#6EE7B7' : '#334155'}
                      />
                      <text x={x + 22} y={y + 31} textAnchor="middle" className="fill-slate-100 font-mono text-[8px]">
                        LUT
                      </text>
                      {/* Mini FF inside CLB */}
                      <rect
                        x={x + 42}
                        y={y + 19}
                        width={26}
                        height={18}
                        rx={3}
                        fill={isFocus('ff') ? '#059669' : '#1E293B'}
                        stroke={isFocus('ff') ? '#6EE7B7' : '#334155'}
                      />
                      <text x={x + 55} y={y + 31} textAnchor="middle" className="fill-slate-100 font-mono text-[8px]">
                        FF
                      </text>
                    </g>
                  );
                }),
              )}

              {/* Contextual Diagram Callout */}
              <text x={320} y={429} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
                All 7 subsystems coexist on one silicon die; unrelated blocks dim while inspecting each role.
              </text>
            </svg>
          </div>

          {/* Right: Structured Two-Layer Explanation + Simplified CLB Internal Diagram */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <span className="font-mono text-xs text-amber-400">
                  Component {activeSpec.order} of 07
                </span>
                <span
                  className={`font-mono text-xs font-medium ${
                    activeSpec.roleColor === 'emerald'
                      ? 'text-emerald-300'
                      : activeSpec.roleColor === 'sky'
                        ? 'text-sky-300'
                        : 'text-amber-300'
                  }`}
                >
                  {activeSpec.roleColor === 'emerald'
                    ? 'Logic Resource'
                    : activeSpec.roleColor === 'sky'
                      ? 'Signal & Routing'
                      : 'Control & Switching'}
                </span>
              </div>

              <h3 className="mt-4 font-display text-2xl font-semibold text-slate-50">
                {activeSpec.name}
              </h3>

              <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-300">
                <div>
                  <div className="font-mono text-[11px] font-semibold text-slate-400">
                    What it does (Plain Language)
                  </div>
                  <p className="mt-1">{activeSpec.plainPurpose}</p>
                </div>

                <div>
                  <div className="font-mono text-[11px] font-semibold text-slate-400">
                    How it connects
                  </div>
                  <p className="mt-1 text-slate-300">{activeSpec.connections}</p>
                </div>
              </div>

              <GoDeeperPanel title="Technical Function">
                {activeSpec.technicalFunction}
              </GoDeeperPanel>
            </div>

            {/* Simplified CLB Internal Structure (explicitly requested in prompt) */}
            {(activeSpec.id === 'clb' || activeSpec.id === 'lut' || activeSpec.id === 'ff') && (
              <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-semibold text-slate-100">
                    Inside a Simplified CLB
                  </h4>
                  <span className="font-mono text-[11px] text-slate-400">
                    Simplified model
                  </span>
                </div>

                <svg viewBox="0 0 420 130" className="mt-3 w-full select-none">
                  <rect
                    x={8}
                    y={10}
                    width={404}
                    height={110}
                    rx={10}
                    fill="#06080D"
                    stroke="#334155"
                    strokeWidth={1.2}
                  />
                  {/* Inputs */}
                  <line x1={20} y1={45} x2={75} y2={45} stroke="#38BDF8" strokeWidth={2} />
                  <line x1={20} y1={75} x2={75} y2={75} stroke="#38BDF8" strokeWidth={2} />
                  <text x={24} y={39} className="fill-sky-300 font-mono text-[10px]">In A</text>
                  <text x={24} y={69} className="fill-sky-300 font-mono text-[10px]">In B</text>

                  {/* LUT */}
                  <rect
                    x={75}
                    y={28}
                    width={92}
                    height={64}
                    rx={6}
                    fill={isFocus('lut') ? '#064E3B' : '#0F172A'}
                    stroke={isFocus('lut') ? '#10B981' : '#475569'}
                    strokeWidth={1.8}
                  />
                  <text x={121} y={56} textAnchor="middle" className="fill-slate-100 font-mono text-[11px] font-bold">
                    LUT
                  </text>
                  <text x={121} y={72} textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
                    Logic Table
                  </text>

                  {/* LUT to FF and Bypass */}
                  <line x1={167} y1={60} x2={210} y2={60} stroke="#38BDF8" strokeWidth={2} />
                  <path d="M 188 60 L 188 96 L 316 96 L 316 74" fill="none" stroke="#38BDF8" strokeWidth={1.6} />

                  {/* FF */}
                  <rect
                    x={210}
                    y={28}
                    width={82}
                    height={54}
                    rx={6}
                    fill={isFocus('ff') ? '#064E3B' : '#0F172A'}
                    stroke={isFocus('ff') ? '#10B981' : '#475569'}
                    strokeWidth={1.8}
                  />
                  <text x={251} y={52} textAnchor="middle" className="fill-slate-100 font-mono text-[11px] font-bold">
                    Flip-Flop
                  </text>
                  <text x={251} y={67} textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
                    Clocked Reg
                  </text>

                  {/* Output Mux */}
                  <polygon
                    points="318,36 350,48 350,82 318,94"
                    fill="#111827"
                    stroke="#F59E0B"
                    strokeWidth={1.5}
                  />
                  <text x={334} y={68} textAnchor="middle" className="fill-amber-300 font-mono text-[8.5px]">
                    MUX
                  </text>
                  <line x1={292} y1={52} x2={318} y2={52} stroke="#38BDF8" strokeWidth={2} />
                  <line x1={350} y1={65} x2={398} y2={65} stroke="#10B981" strokeWidth={2.2} />
                  <text x={374} y={57} textAnchor="middle" className="fill-emerald-300 font-mono text-[10px]">
                    Out
                  </text>
                </svg>
                <p className="mt-2 text-xs text-slate-400">
                  The CLB lets you pick either the immediate LUT result (bypass path) or the clocked Flip-Flop output. Exact CLB composition varies between FPGA families.
                </p>
              </div>
            )}

            <AnimationControls
              isPlaying={isPlaying}
              onTogglePlay={() => {
                if (!isPlaying && activeIndex >= ARCH_COMPONENTS.length - 1) {
                  setActiveIndex(0);
                }
                setIsPlaying((v) => !v);
              }}
              onStepForward={() => {
                setIsPlaying(false);
                setActiveIndex((prev) => (prev + 1) % ARCH_COMPONENTS.length);
              }}
              onReplay={() => {
                setActiveIndex(0);
                setIsPlaying(true);
              }}
              currentStep={activeIndex}
              totalSteps={ARCH_COMPONENTS.length}
              stepLabel={activeSpec.name.split(' (')[0]}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
