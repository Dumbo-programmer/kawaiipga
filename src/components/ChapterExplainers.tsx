import React, { useEffect, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { generateLutTruthTable, identifyLutFunction } from '../fpga/logic';
import type { Bit } from '../fpga/types';

export const ChapterExplainers: React.FC = () => {
  // Chapter 1: Floating LUT
  const [floatBits, setFloatBits] = useState<[Bit, Bit, Bit, Bit]>([0, 1, 1, 0]);
  const floatTable = generateLutTruthTable(floatBits);

  // Chapter 2: Giant Programmable Interconnect Grid
  const [routeStart, setRouteStart] = useState<{ r: number; c: number }>({ r: 1, c: 0 });
  const [routeEnd, setRouteEnd] = useState<{ r: number; c: number }>({ r: 4, c: 5 });
  const [pickPhase, setPickPhase] = useState<'start' | 'end'>('end');

  // Chapter 3: Configuration Stream entering 4x4 die
  const [streamStep, setStreamStep] = useState<number>(16);
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    if (!streaming) return;
    const timer = window.setInterval(() => {
      setStreamStep((prev) => {
        if (prev >= 16) {
          setStreaming(false);
          return 16;
        }
        return prev + 1;
      });
    }, 140);
    return () => window.clearInterval(timer);
  }, [streaming]);

  // Chapter 4: Sequential CPU vs Parallel FPGA Datapaths
  const [raceRunning, setRaceRunning] = useState(false);
  const [raceCycle, setRaceCycle] = useState(0); // 0..4

  useEffect(() => {
    if (!raceRunning) return;
    const timer = window.setInterval(() => {
      setRaceCycle((prev) => {
        if (prev >= 4) {
          setRaceRunning(false);
          return 4;
        }
        return prev + 1;
      });
    }, 520);
    return () => window.clearInterval(timer);
  }, [raceRunning]);

  const startRace = () => {
    setRaceCycle(0);
    setRaceRunning(true);
  };

  return (
    <section
      id="chapters"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-20 px-6 md:px-10">
        <div>
          <p className="font-mono text-xs text-amber-400">07. Four Core Principles</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            How Reconfigurable Silicon Thinks
          </h2>
        </div>

        {/* CHAPTER 1: THE LUT CHAPTER (Floating spatial LUT + surrounding truth table) */}
        <div className="grid grid-cols-1 items-center gap-10 border-t border-slate-800/70 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs text-sky-400">Chapter 01 · The Lookup Table</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-slate-50">
              Logic Stored as Memory
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Instead of etching fixed AND or XOR transistors, an FPGA stores the truth table inside tiny SRAM cells. Flipping any of the four memory bits instantaneously changes the hardware gate.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="relative flex flex-col items-center gap-6 rounded-2xl border border-slate-800 bg-[#06080D] p-6 md:flex-row md:justify-between">
              {/* Floating tilted LUT module */}
              <div
                className="w-full max-w-[240px] rounded-xl border border-sky-500/40 bg-[#0B1220] p-4 shadow-2xl"
                style={{ transform: 'perspective(800px) rotateY(-8deg) rotateX(4deg)' }}
              >
                <div className="flex items-center justify-between font-mono text-[11px] text-sky-300">
                  <span>LUT2_SRAM</span>
                  <span>{identifyLutFunction(floatBits).split(' ')[0]}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {floatBits.map((bit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setFloatBits((prev) => {
                          const n = [...prev] as [Bit, Bit, Bit, Bit];
                          n[idx] = n[idx] === 1 ? 0 : 1;
                          return n;
                        })
                      }
                      className={`rounded-md border py-2.5 font-mono text-sm font-bold transition-colors ${
                        bit === 1
                          ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <div className="text-[10px] font-normal text-slate-400">
                        {(idx >> 1) & 1}
                        {idx & 1}
                      </div>
                      {bit}
                    </button>
                  ))}
                </div>
              </div>

              {/* Surrounding Truth Table Constellation */}
              <div className="grid w-full max-w-xs grid-cols-2 gap-2 font-mono text-xs">
                {floatTable.map((row) => (
                  <div
                    key={row.address}
                    className={`rounded-lg border px-3 py-2.5 transition-colors ${
                      row.out === 1
                        ? 'border-amber-500/50 bg-amber-950/30 text-amber-200'
                        : 'border-slate-800 bg-[#0B0F17] text-slate-400'
                    }`}
                  >
                    <div className="text-[10px] text-slate-500">
                      A={row.a}, B={row.b}
                    </div>
                    <div className="mt-0.5 font-bold">Out = {row.out}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CHAPTER 2: THE ROUTING CHAPTER (Giant programmable interconnect grid with light pulse) */}
        <div className="grid grid-cols-1 items-center gap-10 border-t border-slate-800/70 pt-12 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="rounded-2xl border border-slate-800 bg-[#06080D] p-5">
              <div className="mb-3 flex items-center justify-between font-mono text-xs text-slate-400">
                <span>
                  Click grid nodes to set{' '}
                  <strong className="text-sky-300">
                    {pickPhase === 'start' ? 'Source' : 'Destination'}
                  </strong>
                </span>
                <span className="text-amber-300">
                  R{routeStart.r}C{routeStart.c} → R{routeEnd.r}C{routeEnd.c}
                </span>
              </div>

              <svg viewBox="0 0 420 260" className="w-full select-none">
                {/* Interconnect lines */}
                {Array.from({ length: 6 }).map((_, r) => (
                  <line
                    key={`rh-${r}`}
                    x1={35}
                    y1={25 + r * 42}
                    x2={385}
                    y2={25 + r * 42}
                    stroke="rgba(56, 189, 248, 0.14)"
                    strokeWidth={1.5}
                  />
                ))}
                {Array.from({ length: 8 }).map((_, c) => (
                  <line
                    key={`rv-${c}`}
                    x1={35 + c * 50}
                    y1={25}
                    x2={35 + c * 50}
                    y2={235}
                    stroke="rgba(56, 189, 248, 0.14)"
                    strokeWidth={1.5}
                  />
                ))}

                {/* Active Illuminated Manhattan Route + Light Pulse */}
                {(() => {
                  const x1 = 35 + routeStart.c * 50;
                  const y1 = 25 + routeStart.r * 42;
                  const x2 = 35 + routeEnd.c * 50;
                  const y2 = 25 + routeEnd.r * 42;
                  const pathStr = `M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2}`;
                  return (
                    <>
                      <path
                        d={pathStr}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth={3.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle r="5" fill="#FDE68A">
                        <animateMotion dur="1.5s" repeatCount="indefinite" path={pathStr} />
                      </circle>
                    </>
                  );
                })()}

                {/* Switch Matrix Nodes */}
                {Array.from({ length: 6 }).map((_, r) =>
                  Array.from({ length: 8 }).map((__, c) => {
                    const cx = 35 + c * 50;
                    const cy = 25 + r * 42;
                    const isStart = r === routeStart.r && c === routeStart.c;
                    const isEnd = r === routeEnd.r && c === routeEnd.c;
                    return (
                      <circle
                        key={`sw-${r}-${c}`}
                        cx={cx}
                        cy={cy}
                        r={isStart || isEnd ? 8 : 5}
                        fill={isStart ? '#10B981' : isEnd ? '#F59E0B' : '#0F172A'}
                        stroke={isStart || isEnd ? '#FFFFFF' : '#334155'}
                        strokeWidth={1.5}
                        className="cursor-pointer"
                        onClick={() => {
                          if (pickPhase === 'start') {
                            setRouteStart({ r, c });
                            setPickPhase('end');
                          } else {
                            setRouteEnd({ r, c });
                            setPickPhase('start');
                          }
                        }}
                      />
                    );
                  }),
                )}
              </svg>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-5">
            <p className="font-mono text-xs text-sky-400">Chapter 02 · Programmable Interconnect</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-slate-50">
              Roads Made of Switch Matrices
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Over 80% of an FPGA’s silicon area is dedicated to programmable routing channels and switch boxes. Changing multiplexer select bits reroutes electrical signals along completely new physical paths.
            </p>
          </div>
        </div>

        {/* CHAPTER 3: THE CONFIGURATION CHAPTER (Binary stream entering 4x4 die) */}
        <div className="grid grid-cols-1 items-center gap-10 border-t border-slate-800/70 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs text-sky-400">Chapter 03 · Configuration Stream</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-slate-50">
              Streaming Geometry Into Silicon
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              At power-up, a serial stream of ones and zeros shifts through internal configuration frames—waking up every LUT and switch box across the die in milliseconds.
            </p>
            <button
              type="button"
              onClick={() => {
                setStreamStep(0);
                setStreaming(true);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0B0F17] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500/60"
            >
              <Play className="h-3.5 w-3.5 text-amber-400" />
              <span>Replay Bitstream Load</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-800 bg-[#06080D] p-5">
              <div className="mb-3 overflow-hidden rounded border border-slate-800 bg-[#0B0F17] px-3 py-2 font-mono text-xs text-amber-300">
                STREAM IN →{' '}
                {Array.from({ length: 16 })
                  .map((_, i) => (i < streamStep ? ((i * 7 + 3) % 2 === 0 ? '1011' : '0110') : '····'))
                  .join(' ')}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 16 }).map((_, idx) => {
                  const active = idx < streamStep;
                  return (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3 font-mono text-xs transition-all ${
                        active
                          ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-200'
                          : 'border-slate-800 bg-[#0B0F17] text-slate-600'
                      }`}
                    >
                      <div className="text-[10px] text-slate-400">TILE_{String(idx).padStart(2, '0')}</div>
                      <div className="mt-1 font-bold">
                        {active ? (idx % 3 === 0 ? 'XOR' : idx % 2 === 0 ? 'AND' : 'RTE') : '0000'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* CHAPTER 4: THE PARALLELISM CHAPTER (Sequential CPU vs Parallel FPGA Datapath) */}
        <div className="grid grid-cols-1 items-center gap-10 border-t border-slate-800/70 pt-12 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="rounded-2xl border border-slate-800 bg-[#06080D] p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-xs text-slate-300 tabular-nums">
                  Elapsed Clock Cycles: <strong className="text-amber-300">{raceCycle}</strong> / 4
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={startRace}
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    <Play className="h-3 w-3" />
                    <span>Run Execution Race</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRaceRunning(false);
                      setRaceCycle(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Sequential CPU */}
                <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
                  <div className="font-mono text-xs font-semibold text-slate-200">
                    Sequential CPU (1 Core)
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Fetches &amp; executes 1 instruction per cycle (4 cycles total).
                  </p>
                  <div className="mt-3 space-y-2 font-mono text-xs">
                    {['Op 1: A0 ^ B0', 'Op 2: A1 & B1', 'Op 3: A2 | B2', 'Op 4: ~A3'].map((op, i) => {
                      const done = raceCycle > i;
                      const current = raceCycle === i + 1;
                      return (
                        <div
                          key={op}
                          className={`flex items-center justify-between rounded border px-2.5 py-1.5 ${
                            current
                              ? 'border-sky-400 bg-sky-950/40 text-sky-200'
                              : done
                                ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                                : 'border-slate-800 text-slate-500'
                          }`}
                        >
                          <span>{op}</span>
                          <span>{done ? `Cycle ${i + 1}` : 'Queued'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Parallel FPGA */}
                <div className="rounded-xl border border-amber-500/30 bg-[#0B0F17] p-4">
                  <div className="font-mono text-xs font-semibold text-amber-300">
                    Parallel FPGA Fabric (4 Datapaths)
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Dedicated hardware CLBs process all 4 paths simultaneously in 1 cycle.
                  </p>
                  <div className="mt-3 space-y-2 font-mono text-xs">
                    {['CLB_0: A0 ^ B0', 'CLB_1: A1 & B1', 'CLB_2: A2 | B2', 'CLB_3: ~A3'].map((op) => {
                      const done = raceCycle >= 1;
                      return (
                        <div
                          key={op}
                          className={`flex items-center justify-between rounded border px-2.5 py-1.5 ${
                            done
                              ? 'border-amber-500/50 bg-amber-950/30 text-amber-200'
                              : 'border-slate-800 text-slate-500'
                          }`}
                        >
                          <span>{op}</span>
                          <span>{done ? 'Done (Cycle 1)' : 'Idle'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-5">
            <p className="font-mono text-xs text-sky-400">Chapter 04 · True Spatial Parallelism</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-slate-50">
              Time-Multiplexed vs. Spatial Hardware
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              A microprocessor shares one ALU over time. An FPGA lays out dedicated physical datapaths side by side in silicon so thousands of operations compute on the very same clock tick.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
