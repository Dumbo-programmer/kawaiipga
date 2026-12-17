import React, { useEffect, useMemo, useState } from 'react';
import { coordKey, evaluateFabric } from '../../fpga/logic';
import { buildPresetFabric } from '../../fpga/presets';
import type { Bit } from '../../fpga/types';
import {
  AnimationControls,
  ArchitectureOverviewStrip,
  GoDeeperPanel,
} from '../explainer/ExplainerPrimitives';

interface ReconfigStep {
  step: number;
  title: string;
  explanation: string;
  activeComponent: ('clb' | 'lut' | 'interconnect' | 'switch_matrix' | 'io')[];
}

const STEPS: ReconfigStep[] = [
  {
    step: 0,
    title: 'Initial State · XOR Gate Configured',
    explanation:
      'Our FPGA currently implements a single XOR gate (Y = A ^ B). One CLB holds LUT bits [0110], while three routing segments connect IN_A and IN_B through it to OUT_Y.',
    activeComponent: ['lut', 'interconnect'],
  },
  {
    step: 1,
    title: 'Step 1 · New Half Adder Configuration Prepared',
    explanation:
      'Implementation tools compile the new Half Adder goal—producing both SUM (A ^ B) and CARRY (A & B)—into target configuration frames for the FPGA.',
    activeComponent: ['clb'],
  },
  {
    step: 2,
    title: 'Step 2 · Configuration Stream Enters Frame Buffer',
    explanation:
      'A stream of configuration bits loads into the FPGA’s configuration controller. Notice the physical silicon die stays completely unchanged.',
    activeComponent: ['io'],
  },
  {
    step: 3,
    title: 'Step 3 · CLB LUT Contents Updated',
    explanation:
      'CLB_02_04 keeps XOR [0110] for SUM, while CLB_05_04 receives AND [0001] to compute the new CARRY bit.',
    activeComponent: ['lut', 'clb'],
  },
  {
    step: 4,
    title: 'Step 4 · Programmable Connections Replaced',
    explanation:
      'Old routing selections fade out as switch matrices close new paths connecting IN_A and IN_B to both SUM_XOR and CARRY_AND, feeding OUT_SUM and OUT_CARRY.',
    activeComponent: ['switch_matrix', 'interconnect'],
  },
  {
    step: 5,
    title: 'Step 5 & 6 · Half Adder Ready & Operating',
    explanation:
      'The reconfigured Half Adder is live on silicon! Toggle Inputs A and B below to verify SUM = A XOR B and CARRY = A AND B in real time.',
    activeComponent: ['clb', 'lut', 'interconnect'],
  },
];

export const Chapter06Reconfiguration: React.FC = () => {
  const [stepIdx, setStepIdx] = useState(5);
  const [isPlaying, setIsPlaying] = useState(false);
  const [inputA, setInputA] = useState<Bit>(1);
  const [inputB, setInputB] = useState<Bit>(1);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= STEPS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const xorFabric = useMemo(() => {
    const base = buildPresetFabric('XOR');
    const a = Object.values(base.blocks).find((b) => b.label === 'IN_A');
    const b = Object.values(base.blocks).find((blk) => blk.label === 'IN_B');
    if (a) base.blocks[coordKey(a.row, a.col)].inputValue = inputA;
    if (b) base.blocks[coordKey(b.row, b.col)].inputValue = inputB;
    return evaluateFabric(base).nextState;
  }, [inputA, inputB]);

  const adderFabric = useMemo(() => {
    const base = buildPresetFabric('HALF_ADDER');
    const a = Object.values(base.blocks).find((b) => b.label === 'IN_A');
    const b = Object.values(base.blocks).find((blk) => blk.label === 'IN_B');
    if (a) base.blocks[coordKey(a.row, a.col)].inputValue = inputA;
    if (b) base.blocks[coordKey(b.row, b.col)].inputValue = inputB;
    return evaluateFabric(base).nextState;
  }, [inputA, inputB]);

  const outXor = Object.values(xorFabric.blocks).find((b) => b.label === 'OUT_Y')?.outputValue ?? 0;
  const outSum = Object.values(adderFabric.blocks).find((b) => b.label === 'OUT_SUM')?.outputValue ?? 0;
  const outCarry = Object.values(adderFabric.blocks).find((b) => b.label === 'OUT_CARRY')?.outputValue ?? 0;

  const current = STEPS[stepIdx];
  const isHalfAdderPhase = stepIdx >= 3;
  const newRoutesActive = stepIdx >= 4;

  return (
    <section
      id="chapter-06"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">
            Chapter 06 · How Does the FPGA Actually Reconfigure?
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            Now, let&rsquo;s change the circuit.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Let&rsquo;s watch every resource update as one FPGA changes from an <strong className="text-sky-300">XOR gate</strong> into a <strong className="text-emerald-300">Half Adder</strong> (<span className="font-mono text-xs">SUM = A ^ B</span>, <span className="font-mono text-xs">CARRY = A &amp; B</span>).
          </p>
        </div>

        <div className="mt-6">
          <ArchitectureOverviewStrip
            active={current.activeComponent}
            caption={current.title}
          />
        </div>

        {/* 6-Step Guided Sequence */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Step List */}
          <div className="space-y-2.5 lg:col-span-5">
            {STEPS.map((st, idx) => {
              const active = idx === stepIdx;
              return (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx(idx);
                  }}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-amber-500/60 bg-[#0B0F17]'
                      : 'border-slate-800/70 bg-[#080B12] opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold text-amber-400">{st.title}</div>
                  {active && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{st.explanation}</p>
                  )}
                </button>
              );
            })}

            <p className="pt-1 font-mono text-[11px] leading-relaxed text-slate-500">
              Note: Configuration loads data into the FPGA&rsquo;s configuration resources. The exact configuration mechanism and ordering depend on the device architecture.
            </p>
          </div>

          {/* Right: Visual Hardware Reconfiguration Stage */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="font-mono text-xs text-slate-300">
                Active Hardware:{' '}
                <strong className={isHalfAdderPhase ? 'text-emerald-300' : 'text-sky-300'}>
                  {isHalfAdderPhase ? 'Half Adder (SUM + CARRY)' : 'XOR Gate (Y)'}
                </strong>
              </div>
              {stepIdx === 2 && (
                <div className="font-mono text-xs text-amber-300">
                  Loading Frame Stream → 0110 0001 1011...
                </div>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-[#06080D] p-4">
              <svg viewBox="0 0 600 290" className="w-full select-none" aria-label="XOR to Half Adder reconfiguration diagram">
                {/* Configuration stream bar during Step 2 */}
                {stepIdx === 2 && (
                  <g>
                    <rect x={24} y={10} width={552} height={24} rx={6} fill="#451A03" stroke="#F59E0B" />
                    <text x={300} y={26} textAnchor="middle" className="fill-amber-200 font-mono text-[10px] font-semibold">
                      CONFIGURATION STREAM LOADING INTO SRAM FRAMES → 0110 · 0001 · ROUTING MUX BITS
                    </text>
                  </g>
                )}

                {/* Inputs A and B */}
                <rect x={24} y={66} width={92} height={54} rx={8} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                <text x={70} y={88} textAnchor="middle" className="fill-emerald-200 font-mono text-xs font-bold">IN_A</text>
                <text x={70} y={107} textAnchor="middle" className="fill-white font-mono text-sm font-bold">{inputA}</text>

                <rect x={24} y={176} width={92} height={54} rx={8} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                <text x={70} y={198} textAnchor="middle" className="fill-emerald-200 font-mono text-xs font-bold">IN_B</text>
                <text x={70} y={217} textAnchor="middle" className="fill-white font-mono text-sm font-bold">{inputB}</text>

                {/* Top Path: SUM / XOR CLB */}
                <path
                  d="M 116 93 L 220 93"
                  fill="none"
                  stroke={stepIdx === 0 || newRoutesActive ? '#38BDF8' : '#475569'}
                  strokeWidth={2.4}
                />
                <path
                  d="M 116 203 L 165 203 L 165 113 L 220 113"
                  fill="none"
                  stroke={stepIdx === 0 || newRoutesActive ? '#38BDF8' : '#475569'}
                  strokeWidth={2.4}
                />

                <rect
                  x={220}
                  y={64}
                  width={150}
                  height={72}
                  rx={10}
                  fill={stepIdx === 3 ? '#451A03' : '#064E3B'}
                  stroke={stepIdx === 3 ? '#F59E0B' : '#10B981'}
                  strokeWidth={2}
                />
                <text x={295} y={88} textAnchor="middle" className="fill-slate-100 font-mono text-xs font-bold">
                  {isHalfAdderPhase ? 'CLB_SUM (XOR)' : 'CLB_XOR'}
                </text>
                <text x={295} y={106} textAnchor="middle" className="fill-amber-300 font-mono text-[10px]">
                  LUT: [0 1 1 0]
                </text>
                <text x={295} y={124} textAnchor="middle" className="fill-emerald-300 font-mono text-[10px]">
                  Out = {isHalfAdderPhase ? outSum : outXor}
                </text>

                {/* Bottom Path: CARRY / AND CLB (Inactive in XOR mode, Amber on update, Green when active) */}
                <path
                  d="M 150 93 L 150 190 L 220 190"
                  fill="none"
                  stroke={newRoutesActive ? '#38BDF8' : '#334155'}
                  strokeWidth={newRoutesActive ? 2.4 : 1.4}
                  strokeDasharray={newRoutesActive ? undefined : '4 4'}
                />
                <path
                  d="M 116 210 L 220 210"
                  fill="none"
                  stroke={newRoutesActive ? '#38BDF8' : '#334155'}
                  strokeWidth={newRoutesActive ? 2.4 : 1.4}
                  strokeDasharray={newRoutesActive ? undefined : '4 4'}
                />

                <rect
                  x={220}
                  y={168}
                  width={150}
                  height={72}
                  rx={10}
                  fill={!isHalfAdderPhase ? '#0F172A' : stepIdx === 3 ? '#451A03' : '#064E3B'}
                  stroke={!isHalfAdderPhase ? '#334155' : stepIdx === 3 ? '#F59E0B' : '#10B981'}
                  strokeWidth={2}
                />
                <text x={295} y={192} textAnchor="middle" className="fill-slate-100 font-mono text-xs font-bold">
                  {isHalfAdderPhase ? 'CLB_CARRY (AND)' : 'Idle CLB'}
                </text>
                <text x={295} y={210} textAnchor="middle" className="fill-amber-300 font-mono text-[10px]">
                  {isHalfAdderPhase ? 'LUT: [0 0 0 1]' : 'LUT: [0 0 0 0]'}
                </text>
                <text x={295} y={228} textAnchor="middle" className="fill-emerald-300 font-mono text-[10px]">
                  {isHalfAdderPhase ? `Out = ${outCarry}` : 'Unconfigured'}
                </text>

                {/* Output Routes & Pads */}
                <line
                  x1={370}
                  y1={100}
                  x2={456}
                  y2={100}
                  stroke={stepIdx === 0 || newRoutesActive ? '#38BDF8' : '#475569'}
                  strokeWidth={2.5}
                />
                <rect x={456} y={70} width={116} height={60} rx={8} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                <text x={514} y={93} textAnchor="middle" className="fill-emerald-200 font-mono text-xs font-bold">
                  {isHalfAdderPhase ? 'OUT_SUM' : 'OUT_Y'}
                </text>
                <text x={514} y={114} textAnchor="middle" className="fill-white font-mono text-base font-bold">
                  {isHalfAdderPhase ? outSum : outXor}
                </text>

                <line
                  x1={370}
                  y1={204}
                  x2={456}
                  y2={204}
                  stroke={newRoutesActive ? '#38BDF8' : '#334155'}
                  strokeWidth={newRoutesActive ? 2.5 : 1.4}
                  strokeDasharray={newRoutesActive ? undefined : '4 4'}
                />
                <rect
                  x={456}
                  y={174}
                  width={116}
                  height={60}
                  rx={8}
                  fill={newRoutesActive ? '#064E3B' : '#0F172A'}
                  stroke={newRoutesActive ? '#10B981' : '#334155'}
                  strokeWidth={1.8}
                />
                <text x={514} y={197} textAnchor="middle" className="fill-slate-200 font-mono text-xs font-bold">
                  {newRoutesActive ? 'OUT_CARRY' : 'Idle Pad'}
                </text>
                <text x={514} y={218} textAnchor="middle" className="fill-white font-mono text-base font-bold">
                  {newRoutesActive ? outCarry : '—'}
                </text>
              </svg>
            </div>

            {/* Step 6 Live Operation Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#06080D] p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputA((v) => (v === 1 ? 0 : 1))}
                  className="rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-emerald-500/60"
                >
                  Input A = <span className="text-emerald-400">{inputA}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputB((v) => (v === 1 ? 0 : 1))}
                  className="rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-emerald-500/60"
                >
                  Input B = <span className="text-emerald-400">{inputB}</span>
                </button>
              </div>
              <div className="font-mono text-xs text-slate-200 tabular-nums">
                {isHalfAdderPhase ? (
                  <span>
                    Half Adder Result: <strong className="text-emerald-300">SUM = {outSum}</strong> ·{' '}
                    <strong className="text-amber-300">CARRY = {outCarry}</strong>
                  </span>
                ) : (
                  <span>
                    XOR Result: <strong className="text-sky-300">Y = {outXor}</strong>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4">
              <AnimationControls
                isPlaying={isPlaying}
                onTogglePlay={() => {
                  if (!isPlaying && stepIdx >= STEPS.length - 1) setStepIdx(0);
                  setIsPlaying((v) => !v);
                }}
                onStepForward={() => {
                  setIsPlaying(false);
                  setStepIdx((s) => (s + 1) % STEPS.length);
                }}
                onReplay={() => {
                  setStepIdx(0);
                  setIsPlaying(true);
                }}
                currentStep={stepIdx}
                totalSteps={STEPS.length}
                stepLabel={current.title}
              />
            </div>

            <GoDeeperPanel title="Full vs. Partial Reconfiguration">
              Most devices load a full configuration bitstream at power-up from external flash memory or a host processor. Some modern FPGAs also support dynamic partial reconfiguration—updating one isolated region of the fabric while the rest of the chip continues running uninterrupted.
            </GoDeeperPanel>
          </div>
        </div>
      </div>
    </section>
  );
};
