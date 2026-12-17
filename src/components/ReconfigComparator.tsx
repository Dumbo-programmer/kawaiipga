import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { coordKey, evaluateFabric } from '../fpga/logic';
import { buildPresetFabric } from '../fpga/presets';
import type { Bit } from '../fpga/types';

const RECONFIG_STAGES = [
  '1. Deactivating active XOR routing tracks',
  '2. Loading conceptual configuration frames into SRAM buffer',
  '3. Rewriting CLB LUT contents (0110 → XOR + AND)',
  '4. Re-programming switch matrix multiplexers',
  '5. Activating Half Adder hardware datapath',
];

export const ReconfigComparator: React.FC = () => {
  const [activeConfig, setActiveConfig] = useState<'A' | 'B'>('A');
  const [scrubPercent, setScrubPercent] = useState<number>(0); // 0 = Config A (XOR), 100 = Config B (Half Adder)
  const [inputA, setInputA] = useState<Bit>(1);
  const [inputB, setInputB] = useState<Bit>(1);
  const [reconfigStage, setReconfigStage] = useState<number>(-1);

  const fabricA = useMemo(() => {
    const base = buildPresetFabric('XOR');
    const inA = Object.values(base.blocks).find((b) => b.label === 'IN_A');
    const inB = Object.values(base.blocks).find((b) => b.label === 'IN_B');
    if (inA) base.blocks[coordKey(inA.row, inA.col)].inputValue = inputA;
    if (inB) base.blocks[coordKey(inB.row, inB.col)].inputValue = inputB;
    return evaluateFabric(base).nextState;
  }, [inputA, inputB]);

  const fabricB = useMemo(() => {
    const base = buildPresetFabric('HALF_ADDER');
    const inA = Object.values(base.blocks).find((b) => b.label === 'IN_A');
    const inB = Object.values(base.blocks).find((b) => b.label === 'IN_B');
    if (inA) base.blocks[coordKey(inA.row, inA.col)].inputValue = inputA;
    if (inB) base.blocks[coordKey(inB.row, inB.col)].inputValue = inputB;
    return evaluateFabric(base).nextState;
  }, [inputA, inputB]);

  const triggerReconfigure = () => {
    const targetIsB = activeConfig === 'A';
    setReconfigStage(0);
    let step = 0;
    const timer = window.setInterval(() => {
      step++;
      if (step >= RECONFIG_STAGES.length) {
        window.clearInterval(timer);
        setReconfigStage(-1);
        setActiveConfig(targetIsB ? 'B' : 'A');
        setScrubPercent(targetIsB ? 100 : 0);
      } else {
        setReconfigStage(step);
        setScrubPercent(targetIsB ? Math.round((step / 4) * 100) : Math.round(100 - (step / 4) * 100));
      }
    }, 420);
  };

  useEffect(() => {
    if (reconfigStage === -1) {
      setActiveConfig(scrubPercent >= 50 ? 'B' : 'A');
    }
  }, [scrubPercent, reconfigStage]);

  const outXor = Object.values(fabricA.blocks).find((b) => b.label === 'OUT_Y')?.outputValue ?? 0;
  const outSum = Object.values(fabricB.blocks).find((b) => b.label === 'OUT_SUM')?.outputValue ?? 0;
  const outCarry = Object.values(fabricB.blocks).find((b) => b.label === 'OUT_CARRY')?.outputValue ?? 0;

  return (
    <section
      id="reconfiguration"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-amber-400">04. Hardware Reconfiguration</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              One Chip. Different Hardware.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Compare an XOR circuit (Config A) against a Half Adder (Config B) occupying the exact same silicon coordinates, or scrub smoothly between the two bitstreams.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setInputA((v) => (v === 1 ? 0 : 1))}
              className="rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono text-xs text-slate-200 hover:border-emerald-500/60"
            >
              Test Input A = <span className="font-bold text-emerald-400">{inputA}</span>
            </button>
            <button
              type="button"
              onClick={() => setInputB((v) => (v === 1 ? 0 : 1))}
              className="rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono text-xs text-slate-200 hover:border-emerald-500/60"
            >
              Test Input B = <span className="font-bold text-emerald-400">{inputB}</span>
            </button>
            <button
              type="button"
              onClick={triggerReconfigure}
              disabled={reconfigStage !== -1}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${reconfigStage !== -1 ? 'animate-spin' : ''}`} />
              <span>Reconfigure Hardware</span>
            </button>
          </div>
        </div>

        {/* Conceptual Progress Bar */}
        <div className="mt-6 rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="font-mono text-xs text-slate-300">
              {reconfigStage !== -1 ? (
                <span className="text-amber-300">{RECONFIG_STAGES[reconfigStage]}</span>
              ) : (
                <span>
                  Active Configuration:{' '}
                  <strong className="text-amber-400">
                    {activeConfig === 'A' ? 'Config A (XOR Gate)' : 'Config B (Half Adder)'}
                  </strong>
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-500">
              Conceptual educational reconfiguration sequence (actual vendor protocols vary by FPGA family).
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{
                width: `${
                  reconfigStage !== -1
                    ? ((reconfigStage + 1) / RECONFIG_STAGES.length) * 100
                    : scrubPercent
                }%`,
              }}
            />
          </div>

          {/* Before / After Interactive Scrubber */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <label htmlFor="before-after-scrub" className="font-mono text-xs text-slate-400 whitespace-nowrap">
              Before / After Scrubber:
            </label>
            <input
              id="before-after-scrub"
              type="range"
              min={0}
              max={100}
              value={scrubPercent}
              onChange={(e) => setScrubPercent(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
            <span className="font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
              {scrubPercent}% Adder
            </span>
          </div>
        </div>

        {/* Side-by-Side Silicon Comparison */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Config A Card */}
          <div
            className={`rounded-xl border p-5 transition-colors ${
              activeConfig === 'A'
                ? 'border-sky-500/60 bg-[#0B0F17]'
                : 'border-slate-800/80 bg-[#080B12] opacity-75'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  Configuration A: XOR Gate
                </h3>
                <p className="font-mono text-xs text-slate-400">
                  1 LUT (0110) · 3 Active Routes · 3 I/O Pads
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-sky-300">
                Y = {outXor}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-8 gap-1.5">
              {Object.values(fabricA.blocks).map((b) => {
                const active = b.type !== 'EMPTY';
                return (
                  <div
                    key={`cmpA-${b.id}`}
                    className={`flex h-9 items-center justify-center rounded border font-mono text-[9px] ${
                      active
                        ? b.outputValue === 1
                          ? 'border-sky-400 bg-sky-950/60 text-sky-200 font-bold'
                          : 'border-sky-700/60 bg-slate-900 text-sky-300'
                        : 'border-slate-800/50 bg-[#06080D] text-slate-700'
                    }`}
                    title={`${b.id}: ${b.label}`}
                  >
                    {active ? b.type.slice(0, 3) : '·'}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Config B Card */}
          <div
            className={`rounded-xl border p-5 transition-colors ${
              activeConfig === 'B'
                ? 'border-amber-500/60 bg-[#0B0F17]'
                : 'border-slate-800/80 bg-[#080B12] opacity-75'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  Configuration B: Half Adder
                </h3>
                <p className="font-mono text-xs text-slate-400">
                  2 LUTs (XOR 0110 + AND 0001) · 6 Active Routes · 4 I/O Pads
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono text-sm font-bold text-amber-300">
                <span>SUM={outSum}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                <span>CARRY={outCarry}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-8 gap-1.5">
              {Object.values(fabricB.blocks).map((b) => {
                const active = b.type !== 'EMPTY';
                return (
                  <div
                    key={`cmpB-${b.id}`}
                    className={`flex h-9 items-center justify-center rounded border font-mono text-[9px] ${
                      active
                        ? b.outputValue === 1
                          ? 'border-amber-400 bg-amber-950/60 text-amber-200 font-bold'
                          : 'border-amber-700/60 bg-slate-900 text-amber-300'
                        : 'border-slate-800/50 bg-[#06080D] text-slate-700'
                    }`}
                    title={`${b.id}: ${b.label}`}
                  >
                    {active ? b.type.slice(0, 3) : '·'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
