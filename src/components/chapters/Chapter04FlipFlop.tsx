import React, { useEffect, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import { stepDFlipFlop } from '../../fpga/logic';
import type { Bit } from '../../fpga/types';
import {
  AnimationControls,
  ArchitectureOverviewStrip,
  GoDeeperPanel,
} from '../explainer/ExplainerPrimitives';

interface TimingBeat {
  title: string;
  caption: string;
  d: Bit;
  clk: Bit;
  q: Bit;
  risingEdge: boolean;
}

const GUIDED_BEATS: TimingBeat[] = [
  {
    title: '1. Initial Resting State',
    caption: 'Both Data (D = 0) and stored output (Q = 0) begin at 0 while the clock sits low (CLK = 0).',
    d: 0,
    clk: 0,
    q: 0,
    risingEdge: false,
  },
  {
    title: '2. D Changes Between Clock Edges',
    caption: 'Input D rises to 1 while CLK stays 0. Notice Q remains 0! Unlike a LUT, a Flip-Flop ignores changes on D until an active clock edge arrives.',
    d: 1,
    clk: 0,
    q: 0,
    risingEdge: false,
  },
  {
    title: '3. Rising Clock Edge (0 → 1)',
    caption: 'CLK transitions from 0 to 1. At this exact rising edge, the D Flip-Flop samples D = 1 and latches it into stored output Q = 1.',
    d: 1,
    clk: 1,
    q: 1,
    risingEdge: true,
  },
  {
    title: '4. D Changes Again — Q Holds Steady',
    caption: 'The clock falls back to 0 and D drops to 0. Even though D is now 0, stored output Q stays locked at 1 until the next rising edge.',
    d: 0,
    clk: 0,
    q: 1,
    risingEdge: false,
  },
  {
    title: '5. Next Rising Edge Captures D = 0',
    caption: 'A second rising edge (0 → 1) arrives on CLK. Now the Flip-Flop updates Q = 0 to match the current value of D.',
    d: 0,
    clk: 1,
    q: 0,
    risingEdge: true,
  },
];

export const Chapter04FlipFlop: React.FC = () => {
  // Level 1: Guided Timing Animation
  const [beatIdx, setBeatIdx] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setBeatIdx((prev) => {
        if (prev + 1 >= GUIDED_BEATS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentBeat = GUIDED_BEATS[beatIdx];

  // Level 2: Small Interactive Demonstration
  const [demoD, setDemoD] = useState<Bit>(1);
  const [demoClk, setDemoClk] = useState<Bit>(0);
  const [demoQ, setDemoQ] = useState<Bit>(0);
  const [actionNote, setActionNote] = useState<string>(
    'Data D is 1 and stored output Q is 0. Press Clock Pulse to trigger a rising edge (0 → 1) and watch Q capture D.',
  );

  const handleToggleD = () => {
    const nextD: Bit = demoD === 1 ? 0 : 1;
    setDemoD(nextD);
    setActionNote(
      `Data input D changed to ${nextD}, but no rising clock edge occurred. Stored Q stays at ${demoQ}.`,
    );
  };

  const handleClockPulse = () => {
    // Emit a crisp rising edge (0 -> 1) capture using stepDFlipFlop
    const res = stepDFlipFlop(demoQ, { d: demoD, clkPrev: 0, clkNext: 1, rst: 0 });
    setDemoClk(1);
    setDemoQ(res.q);
    setActionNote(
      `Rising clock edge (0 → 1)! The Flip-Flop sampled D = ${demoD} and updated stored output Q = ${res.q}.`,
    );
    window.setTimeout(() => setDemoClk(0), 260);
  };

  const handleReset = () => {
    const res = stepDFlipFlop(demoQ, { d: demoD, clkPrev: demoClk, clkNext: demoClk, rst: 1 });
    setDemoQ(res.q);
    setActionNote('Reset asserted: stored output Q immediately cleared back to 0.');
  };

  return (
    <section
      id="chapter-04"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 04 · The Flip-Flop</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            Not everything happens instantly.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            A Lookup Table computes answers continuously as inputs change. Real hardware also needs memory to remember what happened on the previous step—and a way to keep thousands of signals synchronized together.
          </p>
        </div>

        <div className="mt-6">
          <ArchitectureOverviewStrip
            active="ff"
            caption="Inside each CLB, a D Flip-Flop synchronizes logic outputs to the chip clock"
          />
        </div>

        {/* Combinational vs Sequential Comparison */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
            <div className="font-mono text-xs font-semibold text-sky-400">Combinational Logic (LUT)</div>
            <h3 className="mt-2 font-display text-xl font-semibold text-slate-100">
              Output depends on current inputs
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              As soon as an input switches from 0 to 1, a combinational circuit updates its output right away. It has no memory of earlier values.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-500/40 bg-[#0B0F17] p-6">
            <div className="font-mono text-xs font-semibold text-emerald-400">Sequential Logic (Flip-Flop)</div>
            <h3 className="mt-2 font-display text-xl font-semibold text-slate-100">
              Output depends on stored state &amp; clock
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              A <strong className="text-slate-100">D Flip-Flop</strong> holds one bit of state (<span className="font-mono text-emerald-300">Q</span>). It ignores changes on its data input (<span className="font-mono text-sky-300">D</span>) until the rising edge (<span className="font-mono text-amber-300">0 → 1</span>) of the clock (<span className="font-mono text-amber-300">CLK</span>).
            </p>
          </div>
        </div>

        {/* LEVEL 1: LABELED DIAGRAM + GUIDED TIMING ANIMATION */}
        <div className="mt-8 rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="font-mono text-[11px] font-semibold text-sky-400">
                Level 1 · Guided Timing Walkthrough
              </span>
              <h3 className="mt-1 font-display text-xl font-semibold text-slate-100">
                {currentBeat.title}
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Rising-edge triggered in this simplified model
            </span>
          </div>

          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
            {currentBeat.caption}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Labeled D Flip-Flop Block Diagram */}
            <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4 lg:col-span-5">
              <svg viewBox="0 0 340 220" className="w-full select-none" aria-label="Labeled D Flip-Flop symbol">
                {/* D Input */}
                <line
                  x1={22}
                  y1={75}
                  x2={105}
                  y2={75}
                  stroke={currentBeat.d === 1 ? '#38BDF8' : '#475569'}
                  strokeWidth={2.5}
                />
                <text x={24} y={62} className="fill-sky-300 font-mono text-xs font-semibold">
                  D (Data) = {currentBeat.d}
                </text>

                {/* CLK Input */}
                <line
                  x1={22}
                  y1={155}
                  x2={105}
                  y2={155}
                  stroke={currentBeat.risingEdge ? '#F59E0B' : '#475569'}
                  strokeWidth={2.5}
                />
                <text x={24} y={142} className="fill-amber-300 font-mono text-xs font-semibold">
                  CLK = {currentBeat.clk} {currentBeat.risingEdge ? '(0→1!)' : ''}
                </text>

                {/* D-FF Box */}
                <rect
                  x={105}
                  y={40}
                  width={130}
                  height={145}
                  rx={10}
                  fill={currentBeat.risingEdge ? '#064E3B' : '#0F172A'}
                  stroke={currentBeat.risingEdge ? '#10B981' : '#475569'}
                  strokeWidth={2}
                />
                {/* Clock edge triangle */}
                <polygon points="105,146 120,155 105,164" fill="none" stroke="#F59E0B" strokeWidth={1.6} />

                <text x={170} y={82} textAnchor="middle" className="fill-slate-100 font-mono text-sm font-bold">
                  D Flip-Flop
                </text>
                <text x={170} y={108} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">
                  {currentBeat.risingEdge ? 'CAPTURING D!' : 'HOLDING STATE'}
                </text>
                <text x={170} y={136} textAnchor="middle" className="fill-emerald-300 font-mono text-xs font-bold">
                  Stored Q = {currentBeat.q}
                </text>

                {/* Q Output */}
                <line
                  x1={235}
                  y1={75}
                  x2={318}
                  y2={75}
                  stroke={currentBeat.q === 1 ? '#10B981' : '#475569'}
                  strokeWidth={2.5}
                />
                <text x={252} y={62} className="fill-emerald-300 font-mono text-xs font-semibold">
                  Q = {currentBeat.q}
                </text>
              </svg>
            </div>

            {/* Animated Timing Diagram */}
            <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4 lg:col-span-7">
              <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-slate-400">
                <span>Animated Timing Diagram</span>
                <span className="text-amber-300">Amber vertical dashed lines = Rising clock edges</span>
              </div>
              <svg viewBox="0 0 540 205" className="w-full select-none" aria-label="D Flip-Flop timing waveform">
                {/* 5 Beat Columns */}
                {GUIDED_BEATS.map((_, colIdx) => {
                  const x = 75 + colIdx * 88;
                  const isCurrent = colIdx === beatIdx;
                  return (
                    <g key={`col-${colIdx}`}>
                      <rect
                        x={x}
                        y={10}
                        width={88}
                        height={180}
                        fill={isCurrent ? 'rgba(245, 158, 11, 0.08)' : 'transparent'}
                      />
                      {GUIDED_BEATS[colIdx].risingEdge && colIdx <= beatIdx && (
                        <line
                          x1={x}
                          y1={14}
                          x2={x}
                          y2={186}
                          stroke="#F59E0B"
                          strokeWidth={1.6}
                          strokeDasharray="4 4"
                        />
                      )}
                      <text x={x + 44} y={198} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
                        t{colIdx + 1}
                      </text>
                    </g>
                  );
                })}

                {/* Labels */}
                <text x={16} y={42} className="fill-sky-300 font-mono text-xs font-bold">D</text>
                <text x={16} y={102} className="fill-amber-300 font-mono text-xs font-bold">CLK</text>
                <text x={16} y={162} className="fill-emerald-300 font-mono text-xs font-bold">Q</text>

                {/* Draw stepped waveforms up to current beatIdx */}
                {(() => {
                  const buildPath = (key: 'd' | 'clk' | 'q', yHigh: number, yLow: number) => {
                    let path = '';
                    for (let i = 0; i <= beatIdx; i++) {
                      const x0 = 75 + i * 88;
                      const x1 = x0 + 88;
                      const y = GUIDED_BEATS[i][key] === 1 ? yHigh : yLow;
                      if (i === 0) {
                        path += `M ${x0} ${y} L ${x1} ${y}`;
                      } else {
                        const prevY = GUIDED_BEATS[i - 1][key] === 1 ? yHigh : yLow;
                        if (prevY !== y) path += ` L ${x0} ${y}`;
                        path += ` L ${x1} ${y}`;
                      }
                    }
                    return path;
                  };
                  return (
                    <>
                      <path d={buildPath('d', 24, 54)} fill="none" stroke="#38BDF8" strokeWidth={2.5} />
                      <path d={buildPath('clk', 84, 114)} fill="none" stroke="#F59E0B" strokeWidth={2.5} />
                      <path d={buildPath('q', 144, 174)} fill="none" stroke="#10B981" strokeWidth={2.8} />
                    </>
                  );
                })()}
              </svg>
            </div>
          </div>

          <div className="mt-4">
            <AnimationControls
              isPlaying={isPlaying}
              onTogglePlay={() => {
                if (!isPlaying && beatIdx >= GUIDED_BEATS.length - 1) setBeatIdx(0);
                setIsPlaying((v) => !v);
              }}
              onStepForward={() => {
                setIsPlaying(false);
                setBeatIdx((i) => (i + 1) % GUIDED_BEATS.length);
              }}
              onReplay={() => {
                setBeatIdx(0);
                setIsPlaying(true);
              }}
              currentStep={beatIdx}
              totalSteps={GUIDED_BEATS.length}
              stepLabel={currentBeat.title}
            />
          </div>
        </div>

        {/* LEVEL 2: SMALL INTERACTIVE EXPERIMENT */}
        <div className="mt-8 rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
          <span className="font-mono text-[11px] font-semibold text-amber-400">
            Level 2 · Small Interactive Experiment
          </span>
          <h3 className="mt-1 font-display text-xl font-semibold text-slate-100">
            Test When Output Q Actually Updates
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Flip Data (D) first—notice Q refuses to move until you press Clock Pulse (0 → 1).
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleD}
              className={`rounded-lg border px-4 py-2.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                demoD === 1
                  ? 'border-sky-500/60 bg-sky-950/50 text-sky-200'
                  : 'border-slate-700 bg-[#06080D] text-slate-300'
              }`}
            >
              Toggle Input D ({demoD})
            </button>

            <button
              type="button"
              onClick={handleClockPulse}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Clock Pulse (0 → 1)</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#06080D] px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5 text-red-400" />
              <span>Reset (Q → 0)</span>
            </button>

            <div className="ml-auto flex items-center gap-4 rounded-lg border border-slate-800 bg-[#06080D] px-4 py-2 font-mono text-xs tabular-nums">
              <span className="text-sky-300">D = {demoD}</span>
              <span className="text-amber-300">CLK = {demoClk}</span>
              <span className={`font-bold ${demoQ === 1 ? 'text-emerald-400' : 'text-slate-300'}`}>
                Stored Q = {demoQ}
              </span>
            </div>
          </div>

          <div
            data-testid="ff-action-note"
            className="mt-4 rounded-xl border border-slate-800 bg-[#06080D] px-4 py-3 text-sm text-slate-200"
          >
            <span className="mr-2 font-mono text-xs font-semibold text-emerald-400">Result:</span>
            {actionNote}
          </div>

          <GoDeeperPanel title="Setup time, hold time, and synchronous pipelines">
            In real silicon, D must remain stable briefly before (setup time) and after (hold time) the rising clock edge so the internal master-slave latches capture a clean logic level without metastability. By placing Flip-Flops after LUTs across every stage of a design, engineers align signals to a predictable clock frequency.
          </GoDeeperPanel>
        </div>
      </div>
    </section>
  );
};
