import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  describeLutChange,
  evalLut2,
  generateLutTruthTable,
  identifyLutFunction,
  LUT_PRESETS,
} from '../../fpga/logic';
import type { Bit } from '../../fpga/types';
import {
  AnimationControls,
  ArchitectureOverviewStrip,
  GoDeeperPanel,
} from '../explainer/ExplainerPrimitives';

const GUIDED_STEPS = [
  {
    title: '1. Runtime Inputs Arrive',
    caption:
      'Suppose our FPGA needs to evaluate A = 1 and B = 0 on a LUT configured as an AND gate ([0, 0, 0, 1]). Notice the 4 stored configuration bits are already sitting in memory.',
  },
  {
    title: '2. Inputs Form a Memory Address',
    caption:
      'Inputs A = 1 and B = 0 combine into the two-bit binary address 10 (decimal slot #2). A LUT treats its runtime inputs as an index into its lookup memory.',
  },
  {
    title: '3. Stored Memory Bit Selected',
    caption:
      'The address decoder points to Cell #2 (address 10), which holds the bit 0. That stored bit moves into channel 2 of the 4:1 multiplexer.',
  },
  {
    title: '4. Output Produced',
    caption:
      'The multiplexer passes Cell #2’s bit straight to Output Y = 0. Because 1 AND 0 equals 0, the lookup produces the exact AND gate answer—without any dedicated AND transistors.',
  },
];

export const Chapter03Lut: React.FC = () => {
  // Level 1: Guided step-by-step walkthrough (locked to clear A=1, B=0 AND example)
  const [guidedStep, setGuidedStep] = useState(3);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setGuidedStep((prev) => {
        if (prev + 1 >= GUIDED_STEPS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  // Level 2: Small interactive demonstration (modify LUT configuration vs runtime inputs)
  const [demoBits, setDemoBits] = useState<[Bit, Bit, Bit, Bit]>([...LUT_PRESETS.AND]);
  const prevBitsRef = useRef<[Bit, Bit, Bit, Bit]>([...LUT_PRESETS.AND]);
  const [changeExplanation, setChangeExplanation] = useState<string>(
    'Starting with AND [0, 0, 0, 1]: Output Y is 1 only when both runtime inputs A and B are 1.',
  );
  const [runtimeA, setRuntimeA] = useState<Bit>(1);
  const [runtimeB, setRuntimeB] = useState<Bit>(0);

  const applyNewBits = (nextBits: [Bit, Bit, Bit, Bit]) => {
    const prev = prevBitsRef.current;
    const diff = describeLutChange(prev, nextBits);
    prevBitsRef.current = [...nextBits] as [Bit, Bit, Bit, Bit];
    setDemoBits(nextBits);
    setChangeExplanation(diff.summary);
  };

  const toggleDemoBit = (idx: number) => {
    const next = [...demoBits] as [Bit, Bit, Bit, Bit];
    next[idx] = next[idx] === 1 ? 0 : 1;
    applyNewBits(next);
  };

  const activeAddressIdx = (runtimeA << 1) | runtimeB;
  const demoOutput = evalLut2(demoBits, runtimeA, runtimeB);
  const demoTruthTable = useMemo(() => generateLutTruthTable(demoBits), [demoBits]);

  return (
    <section
      id="chapter-03"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 03 · The Lookup Table (LUT)</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            How does the FPGA decide what logic to perform?
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Consider a simple question: <strong className="font-semibold text-slate-100">How would you build a circuit that outputs 1 only when both inputs are 1?</strong> That rule defines an <strong className="text-emerald-300">AND gate</strong>, captured completely by the 4-row truth table below.
          </p>
        </div>

        <div className="mt-6">
          <ArchitectureOverviewStrip
            active="lut"
            caption="Inside each CLB, the Lookup Table turns truth tables into addressable memory"
          />
        </div>

        {/* Intro Bridge: AND Truth Table -> Memory Lookup Concept */}
        <div className="mt-8 grid grid-cols-1 gap-6 rounded-2xl border border-slate-800 bg-[#0B0F17] p-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Start with an AND Gate Truth Table
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Because there are 2 binary inputs (A and B), there are only 4 possible combinations: <span className="font-mono text-sky-300">00, 01, 10, 11</span>. Instead of building a rigid AND transistor network, the FPGA stores those four output answers (<span className="font-mono text-amber-300">0, 0, 0, 1</span>) inside 4 tiny memory cells.
            </p>
          </div>
          <div className="lg:col-span-7">
            <table className="w-full overflow-hidden rounded-xl border border-slate-800 bg-[#06080D] text-left font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="px-4 py-2.5">A</th>
                  <th className="px-4 py-2.5">B</th>
                  <th className="px-4 py-2.5">AND Output</th>
                  <th className="px-4 py-2.5">Stored In Memory Slot</th>
                </tr>
              </thead>
              <tbody className="text-slate-200">
                {[
                  { a: 0, b: 0, out: 0, slot: 'Cell #0 (Addr 00)' },
                  { a: 0, b: 1, out: 0, slot: 'Cell #1 (Addr 01)' },
                  { a: 1, b: 0, out: 0, slot: 'Cell #2 (Addr 10)' },
                  { a: 1, b: 1, out: 1, slot: 'Cell #3 (Addr 11)' },
                ].map((row) => (
                  <tr key={row.slot} className="border-b border-slate-800/60 last:border-b-0">
                    <td className="px-4 py-2">{row.a}</td>
                    <td className="px-4 py-2">{row.b}</td>
                    <td className={`px-4 py-2 font-bold ${row.out === 1 ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {row.out}
                    </td>
                    <td className="px-4 py-2 text-amber-300">{row.slot}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* LEVEL 1: GUIDED ANIMATION (A = 1, B = 0 selecting Cell #2) */}
        <div className="mt-8 rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="font-mono text-[11px] font-semibold text-sky-400">
                Level 1 · Guided Visual Walkthrough
              </span>
              <h3 className="mt-1 font-display text-xl font-semibold text-slate-100">
                {GUIDED_STEPS[guidedStep].title}
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Example Inputs: A = 1, B = 0 (AND LUT)
            </span>
          </div>

          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
            {GUIDED_STEPS[guidedStep].caption}
          </p>

          <div className="mt-5 rounded-xl border border-slate-800 bg-[#06080D] p-4">
            <svg
              viewBox="0 0 680 270"
              className="w-full select-none"
              aria-label="Step-by-step animated 2-input LUT lookup for A=1, B=0"
            >
              {/* Runtime Inputs A=1, B=0 */}
              <g className={guidedStep >= 0 ? 'opacity-100' : 'opacity-30'}>
                <rect x={24} y={56} width={94} height={44} rx={8} fill="#064E3B" stroke="#10B981" strokeWidth={1.8} />
                <text x={71} y={74} textAnchor="middle" className="fill-emerald-200 font-mono text-[10px]">INPUT A</text>
                <text x={71} y={91} textAnchor="middle" className="fill-white font-mono text-sm font-bold">1</text>

                <rect x={24} y={118} width={94} height={44} rx={8} fill="#0F172A" stroke="#38BDF8" strokeWidth={1.5} />
                <text x={71} y={136} textAnchor="middle" className="fill-sky-200 font-mono text-[10px]">INPUT B</text>
                <text x={71} y={153} textAnchor="middle" className="fill-slate-200 font-mono text-sm font-bold">0</text>
              </g>

              {/* Wires to Address Decoder */}
              <path
                d="M 118 78 L 165 78 L 165 188 L 185 188"
                fill="none"
                stroke={guidedStep >= 1 ? '#38BDF8' : '#334155'}
                strokeWidth={guidedStep >= 1 ? 2.5 : 1.5}
              />
              <path
                d="M 118 140 L 148 140 L 148 212 L 185 212"
                fill="none"
                stroke={guidedStep >= 1 ? '#38BDF8' : '#334155'}
                strokeWidth={guidedStep >= 1 ? 2.5 : 1.5}
              />

              {/* Address Decoder */}
              <g className={guidedStep >= 1 ? 'opacity-100' : 'opacity-35'}>
                <rect
                  x={185}
                  y={166}
                  width={158}
                  height={72}
                  rx={8}
                  fill="#0F172A"
                  stroke={guidedStep >= 1 ? '#38BDF8' : '#334155'}
                  strokeWidth={guidedStep >= 1 ? 2 : 1.2}
                />
                <text x={264} y={190} textAnchor="middle" className="fill-sky-300 font-mono text-[10px] font-semibold">
                  ADDRESS DECODER
                </text>
                <text x={264} y={211} textAnchor="middle" className="fill-slate-100 font-mono text-xs font-bold">
                  {guidedStep >= 1 ? 'Addr = 10 (Cell #2)' : 'Waiting for A, B...'}
                </text>
                <text x={264} y={228} textAnchor="middle" className="fill-slate-400 font-mono text-[9.5px]">
                  Selects stored bit #2
                </text>
              </g>

              {/* 4 Stored Configuration Bits */}
              {[0, 0, 0, 1].map((bit, i) => {
                const cy = 44 + i * 44;
                const isPicked = guidedStep >= 2 && i === 2;
                return (
                  <g key={`guided-cell-${i}`}>
                    <rect
                      x={220}
                      y={cy - 16}
                      width={122}
                      height={32}
                      rx={6}
                      fill={isPicked ? '#451A03' : '#0B0F17'}
                      stroke={isPicked ? '#F59E0B' : '#334155'}
                      strokeWidth={isPicked ? 2.2 : 1.2}
                    />
                    <text x={242} y={cy + 4} className="fill-slate-400 font-mono text-[10px]">
                      M[{(i >> 1) & 1}{i & 1}]
                    </text>
                    <text
                      x={318}
                      y={cy + 5}
                      textAnchor="middle"
                      className={`font-mono text-sm font-bold ${
                        isPicked ? 'fill-amber-300' : 'fill-slate-300'
                      }`}
                    >
                      {bit}
                    </text>
                    <line
                      x1={342}
                      y1={cy}
                      x2={425}
                      y2={cy}
                      stroke={isPicked && guidedStep >= 3 ? '#38BDF8' : '#334155'}
                      strokeWidth={isPicked && guidedStep >= 3 ? 3 : 1.4}
                    />
                  </g>
                );
              })}

              {/* Decoder -> MUX select line */}
              <path
                d="M 343 202 L 456 202 L 456 176"
                fill="none"
                stroke={guidedStep >= 2 ? '#F59E0B' : '#334155'}
                strokeWidth={guidedStep >= 2 ? 2.2 : 1.3}
                strokeDasharray="4 3"
              />

              {/* 4:1 Multiplexer */}
              <g className={guidedStep >= 2 ? 'opacity-100' : 'opacity-40'}>
                <polygon
                  points="425,24 486,54 486,166 425,196"
                  fill="#0F172A"
                  stroke={guidedStep >= 3 ? '#38BDF8' : '#475569'}
                  strokeWidth={2}
                />
                <text x={456} y={104} textAnchor="middle" className="fill-sky-300 font-mono text-xs font-bold">
                  4:1
                </text>
                <text x={456} y={122} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">
                  MUX
                </text>
              </g>

              {/* Output Line + Result Y */}
              <line
                x1={486}
                y1={110}
                x2={546}
                y2={110}
                stroke={guidedStep >= 3 ? '#10B981' : '#334155'}
                strokeWidth={guidedStep >= 3 ? 3 : 1.5}
              />
              <g className={guidedStep >= 3 ? 'opacity-100' : 'opacity-35'}>
                <rect
                  x={546}
                  y={78}
                  width={108}
                  height={64}
                  rx={8}
                  fill={guidedStep >= 3 ? '#064E3B' : '#0F172A'}
                  stroke={guidedStep >= 3 ? '#10B981' : '#334155'}
                  strokeWidth={2}
                />
                <text x={600} y={100} textAnchor="middle" className="fill-emerald-200 font-mono text-[10px]">
                  OUTPUT Y
                </text>
                <text x={600} y={126} textAnchor="middle" className="fill-white font-mono text-xl font-bold">
                  {guidedStep >= 3 ? '0' : '?'}
                </text>
              </g>
            </svg>
          </div>

          <div className="mt-4">
            <AnimationControls
              isPlaying={isPlaying}
              onTogglePlay={() => {
                if (!isPlaying && guidedStep >= GUIDED_STEPS.length - 1) {
                  setGuidedStep(0);
                }
                setIsPlaying((v) => !v);
              }}
              onStepForward={() => {
                setIsPlaying(false);
                setGuidedStep((s) => (s + 1) % GUIDED_STEPS.length);
              }}
              onReplay={() => {
                setGuidedStep(0);
                setIsPlaying(true);
              }}
              currentStep={guidedStep}
              totalSteps={GUIDED_STEPS.length}
              stepLabel={GUIDED_STEPS[guidedStep].title}
            />
          </div>
        </div>

        {/* LEVEL 2: SMALL INTERACTIVE EXPERIMENT */}
        <div className="mt-8 rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="font-mono text-[11px] font-semibold text-amber-400">
                Level 2 · Small Interactive Experiment
              </span>
              <h3 className="mt-1 font-display text-xl font-semibold text-slate-100">
                Try Reprogramming the LUT Memory Bits
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Select a logic preset or click individual stored memory bits below, then test different runtime inputs A &amp; B.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['AND', 'OR', 'XOR', 'NAND'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyNewBits([...LUT_PRESETS[preset]])}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    demoBits.join('') === LUT_PRESETS[preset].join('')
                      ? 'border border-amber-500/60 bg-amber-500/20 text-amber-200'
                      : 'border border-slate-800 bg-[#06080D] text-slate-300 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Configuration Data vs Runtime Inputs Distinction */}
            <div className="space-y-5 lg:col-span-6">
              <div className="rounded-xl border border-amber-500/30 bg-[#06080D] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    1. Configuration Data (Stored at Programming Time)
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {identifyLutFunction(demoBits)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  These 4 bits live in SRAM configuration memory and define what gate the LUT behaves like. Click any cell to flip its bit:
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2 font-mono">
                  {demoBits.map((bit, i) => {
                    const isActiveAddr = i === activeAddressIdx;
                    return (
                      <button
                        key={`demo-bit-${i}`}
                        type="button"
                        onClick={() => toggleDemoBit(i)}
                        className={`rounded-lg border py-2.5 text-center transition-colors ${
                          isActiveAddr
                            ? 'border-amber-400 bg-amber-950/50 text-amber-200 ring-1 ring-amber-400/50'
                            : 'border-slate-800 bg-[#0B0F17] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400">
                          Addr {(i >> 1) & 1}{i & 1}
                        </div>
                        <div className="mt-0.5 text-base font-bold">{bit}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-sky-500/30 bg-[#06080D] p-4">
                <div className="font-mono text-xs font-semibold text-sky-300">
                  2. Runtime Inputs (Signals Flowing During Operation)
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Toggle A and B while the circuit runs. Notice the stored configuration doesn&rsquo;t change—only which cell is selected:
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setRuntimeA((v) => (v === 1 ? 0 : 1))}
                    className={`rounded-lg border px-4 py-2 font-mono text-xs font-semibold transition-colors ${
                      runtimeA === 1
                        ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300'
                        : 'border-slate-700 bg-[#0B0F17] text-slate-300'
                    }`}
                  >
                    Runtime Input A = {runtimeA}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuntimeB((v) => (v === 1 ? 0 : 1))}
                    className={`rounded-lg border px-4 py-2 font-mono text-xs font-semibold transition-colors ${
                      runtimeB === 1
                        ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300'
                        : 'border-slate-700 bg-[#0B0F17] text-slate-300'
                    }`}
                  >
                    Runtime Input B = {runtimeB}
                  </button>
                  <div className="ml-auto font-mono text-xs text-slate-200">
                    Selected Addr <span className="text-amber-300">{runtimeA}{runtimeB}</span> → Output Y ={' '}
                    <span className={`font-bold ${demoOutput === 1 ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {demoOutput}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Updating Truth Table + What Changed & Why */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-6">
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
                <div className="mb-2 flex items-center justify-between font-mono text-xs">
                  <span className="text-slate-300">Resulting Truth Table</span>
                  <span className="text-emerald-300">{identifyLutFunction(demoBits)}</span>
                </div>
                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2">A</th>
                      <th className="py-2">B</th>
                      <th className="py-2">Address</th>
                      <th className="py-2">Output Y</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demoTruthTable.map((row) => {
                      const isRowActive = row.index === activeAddressIdx;
                      return (
                        <tr
                          key={row.address}
                          className={`border-b border-slate-800/50 last:border-b-0 ${
                            isRowActive ? 'bg-amber-500/10 text-amber-200' : 'text-slate-300'
                          }`}
                        >
                          <td className="py-2">{row.a}</td>
                          <td className="py-2">{row.b}</td>
                          <td className="py-2">{row.address}</td>
                          <td className={`py-2 font-bold ${row.out === 1 ? 'text-emerald-400' : 'text-slate-400'}`}>
                            {row.out} {isRowActive ? '← active' : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div
                data-testid="lut-change-explanation"
                className="rounded-xl border border-slate-800 bg-[#06080D] p-4 text-sm leading-relaxed text-slate-300"
              >
                <div className="font-mono text-[11px] font-semibold text-amber-400">
                  What Changed &amp; Why
                </div>
                <p className="mt-1">{changeExplanation}</p>
              </div>
            </div>
          </div>

          <GoDeeperPanel title="Formal definition: K-input Lookup Table">
            A K-input LUT implements any combinational Boolean function by storing 2^K configuration bits in SRAM (4 bits for a 2-input LUT, 16 bits for a 4-input LUT, 64 bits for a 6-input LUT). Runtime input signals select the corresponding stored bit through a multiplexer tree—making the logic function completely reprogrammable without changing silicon transistors.
          </GoDeeperPanel>
        </div>
      </div>
    </section>
  );
};
