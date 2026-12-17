import React, { useEffect, useMemo, useState } from 'react';
import { GitCompare, Play, Pause, RotateCcw, Shuffle, Zap } from 'lucide-react';
import {
  buildInitialFlipFlopSamples,
  evalLut2,
  generateLutTruthTable,
  identifyLutFunction,
  LUT_PRESETS,
  stepDFlipFlop,
} from '../fpga/logic';
import type { Bit, FlipFlopSample } from '../fpga/types';

export const LogicLabs: React.FC = () => {
  // LUT Explorer State
  const [inputA, setInputA] = useState<Bit>(1);
  const [inputB, setInputB] = useState<Bit>(0);
  const [lutBits, setLutBits] = useState<[Bit, Bit, Bit, Bit]>([...LUT_PRESETS.XOR]);
  const [compareMode, setCompareMode] = useState(false);
  const [lutBitsB, setLutBitsB] = useState<[Bit, Bit, Bit, Bit]>([...LUT_PRESETS.AND]);

  const selectedIndex = (inputA << 1) | inputB;
  const outputY = evalLut2(lutBits, inputA, inputB);
  const outputYB = evalLut2(lutBitsB, inputA, inputB);
  const truthRows = useMemo(() => generateLutTruthTable(lutBits), [lutBits]);
  const truthRowsB = useMemo(() => generateLutTruthTable(lutBitsB), [lutBitsB]);

  const toggleLutBit = (idx: number) => {
    setLutBits((prev) => {
      const next = [...prev] as [Bit, Bit, Bit, Bit];
      next[idx] = next[idx] === 1 ? 0 : 1;
      return next;
    });
  };

  const toggleLutBitB = (idx: number) => {
    setLutBitsB((prev) => {
      const next = [...prev] as [Bit, Bit, Bit, Bit];
      next[idx] = next[idx] === 1 ? 0 : 1;
      return next;
    });
  };

  const randomizeLut = () => {
    const next: [Bit, Bit, Bit, Bit] = [
      Math.random() > 0.5 ? 1 : 0,
      Math.random() > 0.5 ? 1 : 0,
      Math.random() > 0.5 ? 1 : 0,
      Math.random() > 0.5 ? 1 : 0,
    ];
    setLutBits(next);
  };

  // Flip-Flop Laboratory State
  const [dInput, setDInput] = useState<Bit>(1);
  const [clkLevel, setClkLevel] = useState<Bit>(0);
  const [rstActive, setRstActive] = useState<Bit>(0);
  const [qState, setQState] = useState<Bit>(0);
  const [autoClock, setAutoClock] = useState(false);
  const [clockHz, setClockHz] = useState(1.0);
  const [samples, setSamples] = useState<FlipFlopSample[]>(buildInitialFlipFlopSamples);

  const pushSample = (nextClk: Bit, nextD: Bit, nextRst: Bit, prevQ: Bit, prevClk: Bit) => {
    const res = stepDFlipFlop(prevQ, {
      d: nextD,
      clkPrev: prevClk,
      clkNext: nextClk,
      rst: nextRst,
    });
    setQState(res.q);
    setSamples((prev) => {
      const nextCycle = (prev[prev.length - 1]?.cycle ?? 0) + 1;
      const updated = [
        ...prev,
        {
          cycle: nextCycle,
          clk: nextClk,
          d: nextD,
          rst: nextRst,
          q: res.q,
          qBar: res.qBar,
          edgeTriggered: res.edgeTriggered,
        },
      ];
      return updated.slice(-14);
    });
  };

  const handleClockPulse = () => {
    // Emit a rising edge (0 -> 1) then settle or toggle clock level cleanly
    if (clkLevel === 0) {
      setClkLevel(1);
      pushSample(1, dInput, rstActive, qState, 0);
    } else {
      setClkLevel(0);
      pushSample(0, dInput, rstActive, qState, 1);
    }
  };

  const handleResetToggle = () => {
    const nextRst: Bit = rstActive === 1 ? 0 : 1;
    setRstActive(nextRst);
    pushSample(clkLevel, dInput, nextRst, qState, clkLevel);
  };

  useEffect(() => {
    if (!autoClock) return;
    const intervalMs = Math.max(200, Math.round(500 / clockHz));
    const timer = window.setInterval(() => {
      setClkLevel((prevClk) => {
        const nextClk: Bit = prevClk === 0 ? 1 : 0;
        setQState((prevQ) => {
          const res = stepDFlipFlop(prevQ, {
            d: dInput,
            clkPrev: prevClk,
            clkNext: nextClk,
            rst: rstActive,
          });
          setSamples((hist) => {
            const nextCycle = (hist[hist.length - 1]?.cycle ?? 0) + 1;
            return [
              ...hist,
              {
                cycle: nextCycle,
                clk: nextClk,
                d: dInput,
                rst: rstActive,
                q: res.q,
                qBar: res.qBar,
                edgeTriggered: res.edgeTriggered,
              },
            ].slice(-14);
          });
          return res.q;
        });
        return nextClk;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoClock, clockHz, dInput, rstActive]);

  const resetWaveform = () => {
    setAutoClock(false);
    setClkLevel(0);
    setRstActive(0);
    setQState(0);
    setSamples(buildInitialFlipFlopSamples());
  };

  return (
    <section
      id="logic-labs"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <p className="font-mono text-xs text-amber-400">03. Live Digital Logic Laboratory</p>
        <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
          Inside the Lookup Table &amp; Flip-Flop
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Every FPGA logic block pairs programmable combinational memory (a Lookup Table) with an edge-triggered storage register (a D Flip-Flop). Manipulate both directly below.
        </p>

        {/* PART 5: LUT EXPLORER */}
        <div className="mt-10 rounded-xl border border-slate-800 bg-[#0B0F17] p-6 md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-slate-100">
                2-Input Lookup Table (LUT) Explorer
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Click the 4 SRAM memory bits or toggle Inputs A &amp; B to watch the address decoder and 4:1 multiplexer route a live signal.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={randomizeLut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/50 hover:text-white whitespace-nowrap shrink-0"
              >
                <Shuffle className="h-3.5 w-3.5 text-amber-400" />
                <span>Randomize LUT</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                aria-pressed={compareMode}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  compareMode
                    ? 'bg-sky-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                <span>Compare LUTs</span>
              </button>
            </div>
          </div>

          {/* Gate Presets */}
          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            <span className="mr-2 font-mono text-xs text-slate-400">Presets:</span>
            {(['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setLutBits([...LUT_PRESETS[preset]])}
                className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                  lutBits.join('') === LUT_PRESETS[preset].join('')
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                    : 'border border-slate-800 bg-[#06080D] text-slate-400 hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            {/* Physical Programmable LUT SVG Schematic */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
                <svg
                  viewBox="0 0 640 310"
                  className="w-full select-none"
                  aria-label="Interactive 2-input LUT schematic"
                >
                  {/* Address Decoder Box */}
                  <rect
                    x={36}
                    y={196}
                    width={160}
                    height={84}
                    rx={8}
                    fill="#0F172A"
                    stroke="#38BDF8"
                    strokeWidth={1.5}
                  />
                  <text x={116} y={222} textAnchor="middle" className="fill-sky-300 font-mono text-[11px] font-semibold">
                    ADDRESS DECODER
                  </text>
                  <text x={116} y={244} textAnchor="middle" className="fill-slate-300 font-mono text-[12px]">
                    Addr = {inputA}{inputB} (Cell #{selectedIndex})
                  </text>
                  <text x={116} y={264} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
                    Selects MUX channel {selectedIndex}
                  </text>

                  {/* Input Toggle Pins A & B */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setInputA((v) => (v === 1 ? 0 : 1))}
                  >
                    <rect
                      x={16}
                      y={42}
                      width={76}
                      height={44}
                      rx={6}
                      fill={inputA === 1 ? '#064E3B' : '#111827'}
                      stroke={inputA === 1 ? '#10B981' : '#475569'}
                      strokeWidth={1.6}
                    />
                    <text x={54} y={61} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">
                      INPUT A
                    </text>
                    <text x={54} y={77} textAnchor="middle" className="fill-white font-mono text-[14px] font-bold">
                      {inputA}
                    </text>
                  </g>

                  <g
                    className="cursor-pointer"
                    onClick={() => setInputB((v) => (v === 1 ? 0 : 1))}
                  >
                    <rect
                      x={16}
                      y={108}
                      width={76}
                      height={44}
                      rx={6}
                      fill={inputB === 1 ? '#064E3B' : '#111827'}
                      stroke={inputB === 1 ? '#10B981' : '#475569'}
                      strokeWidth={1.6}
                    />
                    <text x={54} y={127} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">
                      INPUT B
                    </text>
                    <text x={54} y={143} textAnchor="middle" className="fill-white font-mono text-[14px] font-bold">
                      {inputB}
                    </text>
                  </g>

                  {/* Wires from Inputs to Address Decoder */}
                  <polyline
                    points="92,64 116,64 116,196"
                    fill="none"
                    stroke={inputA === 1 ? '#10B981' : '#475569'}
                    strokeWidth={2}
                  />
                  <polyline
                    points="92,130 144,130 144,196"
                    fill="none"
                    stroke={inputB === 1 ? '#10B981' : '#475569'}
                    strokeWidth={2}
                  />

                  {/* Decoder Select Line to 4:1 MUX */}
                  <polyline
                    points="196,238 415,238 415,198"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />

                  {/* 4 SRAM Configuration Memory Cells */}
                  {[0, 1, 2, 3].map((idx) => {
                    const y = 28 + idx * 50;
                    const isSelected = idx === selectedIndex;
                    const bitVal = lutBits[idx];
                    const addrLabel = `${(idx >> 1) & 1}${idx & 1}`;
                    return (
                      <g
                        key={idx}
                        className="cursor-pointer"
                        onClick={() => toggleLutBit(idx)}
                      >
                        <rect
                          x={224}
                          y={y}
                          width={110}
                          height={38}
                          rx={6}
                          fill={isSelected ? '#291D0B' : '#0F172A'}
                          stroke={isSelected ? '#F59E0B' : '#334155'}
                          strokeWidth={isSelected ? 2.2 : 1.2}
                        />
                        <text x={246} y={y + 23} className="fill-slate-400 font-mono text-[11px]">
                          M[{addrLabel}]
                        </text>
                        <text
                          x={306}
                          y={y + 24}
                          textAnchor="middle"
                          className={`font-mono text-[15px] font-bold ${
                            bitVal === 1 ? 'fill-amber-300' : 'fill-slate-400'
                          }`}
                        >
                          {bitVal}
                        </text>

                        {/* Wire from SRAM Cell to 4:1 MUX */}
                        <line
                          x1={334}
                          y1={y + 19}
                          x2={382}
                          y2={y + 19}
                          stroke={isSelected ? (bitVal === 1 ? '#F59E0B' : '#38BDF8') : '#334155'}
                          strokeWidth={isSelected ? 3 : 1.4}
                        />
                      </g>
                    );
                  })}

                  {/* 4:1 Multiplexer Trapezoid */}
                  <polygon
                    points="382,22 448,58 448,186 382,222"
                    fill="#111827"
                    stroke="#38BDF8"
                    strokeWidth={1.6}
                  />
                  <text
                    x={415}
                    y={116}
                    textAnchor="middle"
                    className="fill-slate-200 font-mono text-[12px] font-semibold"
                  >
                    4:1
                  </text>
                  <text
                    x={415}
                    y={134}
                    textAnchor="middle"
                    className="fill-sky-300 font-mono text-[11px]"
                  >
                    MUX
                  </text>

                  {/* Internal Active Selection Path inside MUX */}
                  <line
                    x1={382}
                    y1={28 + selectedIndex * 50 + 19}
                    x2={448}
                    y2={122}
                    stroke={outputY === 1 ? '#F59E0B' : '#38BDF8'}
                    strokeWidth={3}
                  />

                  {/* Output Wire & Pin Y */}
                  <line
                    x1={448}
                    y1={122}
                    x2={514}
                    y2={122}
                    stroke={outputY === 1 ? '#F59E0B' : '#475569'}
                    strokeWidth={3}
                  />
                  <rect
                    x={514}
                    y={92}
                    width={96}
                    height={60}
                    rx={8}
                    fill={outputY === 1 ? '#291D0B' : '#0F172A'}
                    stroke={outputY === 1 ? '#F59E0B' : '#475569'}
                    strokeWidth={2}
                  />
                  <text x={562} y={114} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">
                    OUTPUT Y
                  </text>
                  <text
                    x={562}
                    y={138}
                    textAnchor="middle"
                    data-testid="lut-output-y"
                    className={`font-mono text-[20px] font-bold ${
                      outputY === 1 ? 'fill-amber-300' : 'fill-slate-300'
                    }`}
                  >
                    {outputY}
                  </text>
                </svg>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 font-mono text-xs">
                  <span className="text-slate-400">
                    Active Function:{' '}
                    <strong className="text-amber-300">{identifyLutFunction(lutBits)}</strong>
                  </span>
                  <span className="text-slate-400">
                    Bits: <strong className="text-slate-200">{lutBits.join('')}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Truth Table & Optional Side-by-Side Comparison */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
                <div className="flex items-center justify-between pb-3">
                  <h4 className="font-mono text-xs font-semibold text-slate-200">
                    {compareMode ? 'LUT A vs LUT B Truth Table' : 'Live Boolean Truth Table'}
                  </h4>
                  <span className="font-mono text-[11px] text-slate-400">
                    Click any Out bit to flip
                  </span>
                </div>

                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2">A</th>
                      <th className="py-2">B</th>
                      <th className="py-2">Addr</th>
                      <th className="py-2">{compareMode ? 'LUT A' : 'Out Y'}</th>
                      {compareMode && <th className="py-2">LUT B</th>}
                      {compareMode && <th className="py-2">Diff</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {truthRows.map((row, idx) => {
                      const isCurrent = row.index === selectedIndex;
                      const bOut = truthRowsB[idx].out;
                      const differs = compareMode && row.out !== bOut;
                      return (
                        <tr
                          key={row.address}
                          className={`border-b border-slate-800/50 transition-colors ${
                            isCurrent ? 'bg-amber-500/10' : ''
                          }`}
                        >
                          <td className="py-2 text-slate-300">{row.a}</td>
                          <td className="py-2 text-slate-300">{row.b}</td>
                          <td className="py-2 text-slate-500">{row.address}</td>
                          <td className="py-2">
                            <button
                              type="button"
                              onClick={() => toggleLutBit(row.index)}
                              className={`rounded px-2.5 py-0.5 font-bold ${
                                row.out === 1
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {row.out}
                            </button>
                          </td>
                          {compareMode && (
                            <td className="py-2">
                              <button
                                type="button"
                                onClick={() => toggleLutBitB(row.index)}
                                className={`rounded px-2.5 py-0.5 font-bold ${
                                  bOut === 1
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {bOut}
                              </button>
                            </td>
                          )}
                          {compareMode && (
                            <td className="py-2">
                              <span
                                className={
                                  differs ? 'font-semibold text-red-400' : 'text-slate-500'
                                }
                              >
                                {differs ? 'DIFF' : 'MATCH'}
                              </span>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {compareMode && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 font-mono text-[11px] text-slate-400">
                    <span>
                      LUT B ({identifyLutFunction(lutBitsB)}) · Out = {outputYB}
                    </span>
                    <div className="flex gap-1">
                      {(['AND', 'OR', 'XOR', 'NAND'] as const).map((fn) => (
                        <button
                          key={fn}
                          type="button"
                          onClick={() => setLutBitsB([...LUT_PRESETS[fn]])}
                          className="rounded border border-slate-800 px-2 py-0.5 hover:text-white"
                        >
                          {fn}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* PART 6: FLIP-FLOP LABORATORY */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-[#0B0F17] p-6 md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-display text-xl font-semibold text-slate-100">
                Edge-Triggered D Flip-Flop Laboratory
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Combinational LUTs react immediately to input changes. Sequential Flip-Flops hold their state and only capture D on the rising edge (0 → 1) of the clock.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleClockPulse}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-400 whitespace-nowrap shrink-0"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>{clkLevel === 0 ? 'Clock Pulse (0 → 1)' : 'Clock Low (1 → 0)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoClock((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
                  autoClock
                    ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {autoClock ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{autoClock ? 'Stop Clock' : 'Auto Clock'}</span>
              </button>
              <button
                type="button"
                onClick={resetWaveform}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Controls & Interactive D-FF Symbol */}
            <div className="space-y-4 lg:col-span-5">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDInput((v) => (v === 1 ? 0 : 1))}
                  className={`rounded-lg border p-3 text-center font-mono text-xs transition-colors ${
                    dInput === 1
                      ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                      : 'border-slate-800 bg-[#06080D] text-slate-300'
                  }`}
                >
                  <div className="text-[10px] text-slate-400">DATA (D)</div>
                  <div className="mt-1 text-lg font-bold">{dInput}</div>
                </button>

                <div className="rounded-lg border border-slate-800 bg-[#06080D] p-3 text-center font-mono text-xs">
                  <div className="text-[10px] text-slate-400">CLOCK</div>
                  <div
                    className={`mt-1 text-lg font-bold ${
                      clkLevel === 1 ? 'text-indigo-300' : 'text-slate-400'
                    }`}
                  >
                    {clkLevel}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResetToggle}
                  className={`rounded-lg border p-3 text-center font-mono text-xs transition-colors ${
                    rstActive === 1
                      ? 'border-red-500/60 bg-red-950/40 text-red-200'
                      : 'border-slate-800 bg-[#06080D] text-slate-300'
                  }`}
                >
                  <div className="text-[10px] text-slate-400">RESET</div>
                  <div className="mt-1 text-lg font-bold">{rstActive}</div>
                </button>
              </div>

              {/* Frequency Slider */}
              <div className="rounded-lg border border-slate-800 bg-[#06080D] px-4 py-3">
                <div className="flex items-center justify-between font-mono text-xs text-slate-300">
                  <label htmlFor="clock-freq-slider">Clock Frequency</label>
                  <span className="text-indigo-300 tabular-nums">{clockHz.toFixed(1)} Hz</span>
                </div>
                <input
                  id="clock-freq-slider"
                  type="range"
                  min={0.5}
                  max={4.0}
                  step={0.5}
                  value={clockHz}
                  onChange={(e) => setClockHz(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-400"
                />
              </div>

              {/* Q and Q-bar Readout */}
              <div className="grid grid-cols-2 gap-3 font-mono">
                <div
                  data-testid="dff-q-output"
                  className={`rounded-lg border p-3 text-center ${
                    qState === 1
                      ? 'border-amber-500/50 bg-amber-950/30 text-amber-200'
                      : 'border-slate-800 bg-[#06080D] text-slate-300'
                  }`}
                >
                  <div className="text-[11px] text-slate-400">Stored Q</div>
                  <div className="mt-1 text-2xl font-bold">{qState}</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#06080D] p-3 text-center text-slate-300">
                  <div className="text-[11px] text-slate-400">Inverted Q̄</div>
                  <div className="mt-1 text-2xl font-bold">{qState === 1 ? 0 : 1}</div>
                </div>
              </div>
            </div>

            {/* Live Timing Waveform Oscilloscope */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-800 bg-[#06080D] p-4">
                <div className="mb-2 flex items-center justify-between font-mono text-xs text-slate-400">
                  <span>Live Timing Diagram (Oscilloscope)</span>
                  <span>Rising-edge markers shown in indigo</span>
                </div>
                <svg viewBox="0 0 600 220" className="w-full select-none">
                  {/* Labels */}
                  {[
                    { name: 'CLK', y: 36, color: '#818CF8' },
                    { name: 'D', y: 86, color: '#10B981' },
                    { name: 'RST', y: 136, color: '#EF4444' },
                    { name: 'Q', y: 186, color: '#F59E0B' },
                  ].map((sig) => (
                    <g key={sig.name}>
                      <text x={8} y={sig.y + 4} className="fill-slate-400 font-mono text-[11px]">
                        {sig.name}
                      </text>
                      <line
                        x1={46}
                        y1={sig.y + 12}
                        x2={590}
                        y2={sig.y + 12}
                        stroke="rgba(148,163,184,0.12)"
                        strokeWidth={1}
                      />
                    </g>
                  ))}

                  {/* Digital Square Waveforms */}
                  {(() => {
                    const startX = 52;
                    const stepW = Math.floor(530 / Math.max(1, samples.length));
                    const buildWave = (getter: (s: FlipFlopSample) => Bit, baseY: number) => {
                      const highY = baseY - 16;
                      const lowY = baseY + 10;
                      let d = '';
                      samples.forEach((s, i) => {
                        const x0 = startX + i * stepW;
                        const x1 = x0 + stepW;
                        const y = getter(s) === 1 ? highY : lowY;
                        if (i === 0) {
                          d += `M ${x0} ${y} L ${x1} ${y}`;
                        } else {
                          const prevY = getter(samples[i - 1]) === 1 ? highY : lowY;
                          if (prevY !== y) d += ` L ${x0} ${y}`;
                          d += ` L ${x1} ${y}`;
                        }
                      });
                      return d;
                    };

                    return (
                      <>
                        {samples.map((s, i) =>
                          s.edgeTriggered ? (
                            <line
                              key={`edge-${s.cycle}`}
                              x1={startX + i * stepW}
                              y1={14}
                              x2={startX + i * stepW}
                              y2={204}
                              stroke="rgba(129, 140, 248, 0.35)"
                              strokeDasharray="3 3"
                            />
                          ) : null,
                        )}
                        <path d={buildWave((s) => s.clk, 36)} fill="none" stroke="#818CF8" strokeWidth={2} />
                        <path d={buildWave((s) => s.d, 86)} fill="none" stroke="#10B981" strokeWidth={2} />
                        <path d={buildWave((s) => s.rst, 136)} fill="none" stroke="#EF4444" strokeWidth={2} />
                        <path d={buildWave((s) => s.q, 186)} fill="none" stroke="#F59E0B" strokeWidth={2.5} />
                      </>
                    );
                  })()}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
