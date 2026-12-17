import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  createChallengeStarter,
  verifyChallengeFabric,
  type ChallengeId,
} from '../fpga/challenge';
import { coordKey, evaluateFabric, identifyLutFunction, LUT_PRESETS } from '../fpga/logic';
import { addRouteToFabric, removeRouteFromFabric } from '../fpga/router';
import type { FabricBlock, FabricState, PinRef } from '../fpga/types';

const CELL = 64;
const SIZE = CELL * 8;

function pinCoord(block: FabricBlock, pin: 'inA' | 'inB' | 'out'): { x: number; y: number } {
  const cx = block.col * CELL + CELL / 2;
  const cy = block.row * CELL + CELL / 2;
  if (pin === 'out') return { x: cx + 22, y: cy };
  if (pin === 'inA') return { x: cx - 22, y: cy - 10 };
  return { x: cx - 22, y: cy + 10 };
}

export const HardwareChallenge: React.FC = () => {
  const [challengeId, setChallengeId] = useState<ChallengeId>('AND_XOR');
  const [rawChallengeFabric, setRawChallengeFabric] = useState<FabricState>(() =>
    createChallengeStarter('AND_XOR'),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingPin, setPendingPin] = useState<PinRef | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<number>(0);
  const [verification, setVerification] = useState<ReturnType<typeof verifyChallengeFabric> | null>(
    null,
  );

  const evalRes = useMemo(() => evaluateFabric(rawChallengeFabric), [rawChallengeFabric]);
  const fabric = evalRes.nextState;

  const blockById = useMemo(() => {
    const m = new Map<string, FabricBlock>();
    Object.values(fabric.blocks).forEach((b) => m.set(b.id, b));
    return m;
  }, [fabric.blocks]);

  const selectedBlock = selectedId ? blockById.get(selectedId) : undefined;

  const switchChallenge = (id: ChallengeId) => {
    setChallengeId(id);
    setRawChallengeFabric(createChallengeStarter(id));
    setSelectedId(null);
    setPendingPin(null);
    setRouteError(null);
    setHintLevel(0);
    setVerification(null);
  };

  const handlePinClick = (e: React.MouseEvent, block: FabricBlock, pin: 'inA' | 'inB' | 'out') => {
    e.stopPropagation();
    if (pin === 'out') {
      setPendingPin({ blockId: block.id, pin: 'out' });
      setRouteError(null);
      return;
    }
    if (pendingPin) {
      const res = addRouteToFabric(fabric, pendingPin, { blockId: block.id, pin });
      if (!res.validation.valid) {
        setRouteError(res.validation.reason ?? 'Invalid route.');
      } else {
        setRawChallengeFabric(res.state);
        setRouteError(null);
        setVerification(null);
      }
      setPendingPin(null);
    }
  };

  const handleCellClick = (block: FabricBlock) => {
    setSelectedId(block.id);
    if (block.type === 'INPUT') {
      const nextVal = block.inputValue === 1 ? 0 : 1;
      setRawChallengeFabric((prev) => ({
        ...prev,
        blocks: {
          ...prev.blocks,
          [coordKey(block.row, block.col)]: {
            ...block,
            inputValue: nextVal,
          },
        },
      }));
    } else if (block.type === 'EMPTY' && !pendingPin) {
      // Allow placing extra LUTs for Challenge 2 (2-bit adder needs ~5 LUTs)
      setRawChallengeFabric((prev) => ({
        ...prev,
        blocks: {
          ...prev.blocks,
          [coordKey(block.row, block.col)]: {
            ...block,
            id: `CLB_${String(block.row).padStart(2, '0')}_${String(block.col).padStart(2, '0')}`,
            type: 'LUT',
            label: `CLB_${block.row}${block.col}`,
            lutBits: [...LUT_PRESETS.XOR],
            active: true,
          },
        },
      }));
      setSelectedId(`CLB_${String(block.row).padStart(2, '0')}_${String(block.col).padStart(2, '0')}`);
    }
  };

  const toggleSelectedLutBit = (idx: number) => {
    if (!selectedBlock || selectedBlock.type !== 'LUT') return;
    const nextBits = [...selectedBlock.lutBits] as [0 | 1, 0 | 1, 0 | 1, 0 | 1];
    nextBits[idx] = nextBits[idx] === 1 ? 0 : 1;
    setRawChallengeFabric((prev) => ({
      ...prev,
      blocks: {
        ...prev.blocks,
        [coordKey(selectedBlock.row, selectedBlock.col)]: {
          ...selectedBlock,
          lutBits: nextBits,
        },
      },
    }));
    setVerification(null);
  };

  const setSelectedLutPreset = (preset: keyof typeof LUT_PRESETS) => {
    if (!selectedBlock || selectedBlock.type !== 'LUT') return;
    setRawChallengeFabric((prev) => ({
      ...prev,
      blocks: {
        ...prev.blocks,
        [coordKey(selectedBlock.row, selectedBlock.col)]: {
          ...selectedBlock,
          lutBits: [...LUT_PRESETS[preset]],
        },
      },
    }));
    setVerification(null);
  };

  const hints =
    challengeId === 'AND_XOR'
      ? [
          'Hint 1: Configure STAGE_1 as an AND gate (LUT bits 0001) and connect IN_A and IN_B to its InA and InB pins.',
          'Hint 2: Configure STAGE_2 as an XOR gate (LUT bits 0110) and connect STAGE_1.out and IN_C.out to STAGE_2.',
          'Hint 3: Connect STAGE_2.out to OUT_Y.inA, then click Verify Design.',
        ]
      : [
          'Hint 1: Bit 0 sum is S0 = A0 XOR B0 (CLB_S0), and carry out C0 = A0 AND B0 (CLB_C0). Route CLB_S0 to OUT_S0.',
          'Hint 2: Click empty cells to place 3 more LUTs for Bit 1: X1 = A1 XOR B1, G1 = A1 AND B1, S1 = X1 XOR C0, P1 = X1 AND C0, and Cout = G1 OR P1.',
          'Hint 3: Route S1 → OUT_S1 and Cout → OUT_COUT, then run Verify Design.',
        ];

  return (
    <section
      id="challenge"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-amber-400">08. Hardware Designer Challenge</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              Become the Hardware Designer
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              {challengeId === 'AND_XOR'
                ? 'Task: Implement Y = (A AND B) XOR C using the available inputs, configurable logic blocks, and programmable routing tracks.'
                : 'Advanced Task: Construct a 2-bit Full Adder (A1A0 + B1B0 → Cout, S1, S0). Click empty grid cells to place additional LUT blocks.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => switchChallenge('AND_XOR')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                challengeId === 'AND_XOR'
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 bg-[#0B0F17] text-slate-300 hover:text-white'
              }`}
            >
              Challenge 1: (A &amp; B) ^ C
            </button>
            <button
              type="button"
              onClick={() => switchChallenge('TWO_BIT_ADDER')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                challengeId === 'TWO_BIT_ADDER'
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 bg-[#0B0F17] text-slate-300 hover:text-white'
              }`}
            >
              Challenge 2: 2-bit Adder
            </button>
          </div>
        </div>

        {routeError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-200"
          >
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <span>{routeError}</span>
          </div>
        )}

        {verification?.passed && (
          <div
            data-testid="challenge-success-banner"
            className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-emerald-500/60 bg-emerald-950/35 px-5 py-4 text-emerald-100"
          >
            <div className="flex items-center gap-3">
              <Award className="h-6 w-6 text-emerald-400" />
              <div>
                <div className="font-display text-base font-semibold">
                  Hardware Verification Passed ({verification.passedRows}/{verification.totalRows} Truth-Table Vectors)
                </div>
                <p className="text-xs text-emerald-200/80">
                  Every signal path and LUT bit matches the target Boolean specification.
                </p>
              </div>
            </div>
            {challengeId === 'AND_XOR' && (
              <button
                type="button"
                onClick={() => switchChallenge('TWO_BIT_ADDER')}
                className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0"
              >
                Try 2-bit Adder Challenge
              </button>
            )}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Challenge Fabric Grid */}
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 lg:col-span-7">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
              <span>
                {pendingPin
                  ? 'Click a target InA / InB pin to complete route'
                  : 'Click Out pin → In pin to route · Click CLBs to edit LUT · Click Inputs to test'}
              </span>
              <button
                type="button"
                onClick={() => switchChallenge(challengeId)}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Challenge</span>
              </button>
            </div>

            <svg viewBox={`-16 -16 ${SIZE + 24} ${SIZE + 24}`} className="mx-auto w-full max-w-[560px] select-none">
              {/* Grid lines */}
              {Array.from({ length: 8 }).map((_, i) => (
                <g key={`cg-${i}`}>
                  <line
                    x1={0}
                    y1={i * CELL + CELL / 2}
                    x2={SIZE}
                    y2={i * CELL + CELL / 2}
                    stroke="rgba(56,189,248,0.08)"
                  />
                  <line
                    x1={i * CELL + CELL / 2}
                    y1={0}
                    x2={i * CELL + CELL / 2}
                    y2={SIZE}
                    stroke="rgba(56,189,248,0.08)"
                  />
                </g>
              ))}

              {/* Routes */}
              {fabric.routes.map((r) => {
                const src = blockById.get(r.from.blockId);
                const dst = blockById.get(r.to.blockId);
                if (!src || !dst) return null;
                const p1 = pinCoord(src, 'out');
                const p2 = pinCoord(dst, r.to.pin as 'inA' | 'inB');
                const midX = (p1.x + p2.x) / 2;
                return (
                  <polyline
                    key={r.id}
                    points={`${p1.x},${p1.y} ${midX},${p1.y} ${midX},${p2.y} ${p2.x},${p2.y}`}
                    fill="none"
                    stroke={
                      verification?.passed
                        ? '#10B981'
                        : r.signalValue === 1
                          ? '#F59E0B'
                          : '#38BDF8'
                    }
                    strokeWidth={2.4}
                    className="cursor-pointer"
                    onClick={() =>
                      setRawChallengeFabric((prev) => removeRouteFromFabric(prev, r.id))
                    }
                  />
                );
              })}

              {/* Blocks */}
              {Object.values(fabric.blocks).map((b) => {
                const x = b.col * CELL + 7;
                const y = b.row * CELL + 7;
                const w = CELL - 14;
                const h = CELL - 14;
                const isSel = b.id === selectedId;
                const isEmpty = b.type === 'EMPTY';

                return (
                  <g
                    key={b.id}
                    transform={`translate(${x},${y})`}
                    className="cursor-pointer"
                    onClick={() => handleCellClick(b)}
                  >
                    <rect
                      width={w}
                      height={h}
                      rx={5}
                      fill={
                        isEmpty
                          ? '#06080D'
                          : verification?.passed
                            ? '#064E3B'
                            : b.outputValue === 1
                              ? '#291D0B'
                              : '#111827'
                      }
                      stroke={
                        isSel
                          ? '#FBBF24'
                          : isEmpty
                            ? 'rgba(148,163,184,0.14)'
                            : verification?.passed
                              ? '#10B981'
                              : '#38BDF8'
                      }
                      strokeWidth={isSel ? 2 : 1.2}
                    />
                    {!isEmpty && (
                      <>
                        <text
                          x={w / 2}
                          y={16}
                          textAnchor="middle"
                          className="fill-slate-200 font-mono text-[7.5px] font-semibold"
                        >
                          {b.label.slice(0, 10)}
                        </text>
                        <text
                          x={w / 2}
                          y={29}
                          textAnchor="middle"
                          className="fill-slate-400 font-mono text-[8px]"
                        >
                          {b.type === 'LUT'
                            ? identifyLutFunction(b.lutBits).split(' ')[0]
                            : b.type}
                        </text>
                        <text
                          x={w / 2}
                          y={42}
                          textAnchor="middle"
                          className="fill-amber-300 font-mono text-[9px] font-bold"
                        >
                          {b.type === 'INPUT' ? `IN:${b.inputValue}` : `Q:${b.outputValue}`}
                        </text>

                        {b.type !== 'INPUT' && (
                          <circle
                            cx={1}
                            cy={h / 2 - 10}
                            r={4.2}
                            fill="#1E293B"
                            stroke="#38BDF8"
                            onClick={(e) => handlePinClick(e, b, 'inA')}
                          />
                        )}
                        {b.type === 'LUT' && (
                          <circle
                            cx={1}
                            cy={h / 2 + 10}
                            r={4.2}
                            fill="#1E293B"
                            stroke="#38BDF8"
                            onClick={(e) => handlePinClick(e, b, 'inB')}
                          />
                        )}
                        {b.type !== 'OUTPUT' && (
                          <circle
                            cx={w - 1}
                            cy={h / 2}
                            r={4.5}
                            fill={pendingPin?.blockId === b.id ? '#FBBF24' : '#10B981'}
                            stroke="#06080D"
                            onClick={(e) => handlePinClick(e, b, 'out')}
                          />
                        )}
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Challenge Inspector, Hints & Exhaustive Truth Table */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setVerification(verifyChallengeFabric(challengeId, fabric))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Verify Design</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHintLevel((h) => Math.min(hints.length, h + 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:text-white whitespace-nowrap shrink-0"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    {hintLevel === 0 ? 'Show Hint' : `Next Hint (${hintLevel}/${hints.length})`}
                  </span>
                </button>
              </div>

              {hintLevel > 0 && (
                <div className="mt-3 space-y-1.5 rounded-lg border border-sky-500/30 bg-sky-950/20 p-3 text-xs text-sky-100">
                  {hints.slice(0, hintLevel).map((h) => (
                    <p key={h}>{h}</p>
                  ))}
                </div>
              )}

              {verification && !verification.passed && verification.diagnostics.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/25 p-3 text-xs text-amber-200">
                  {verification.diagnostics.map((d) => (
                    <p key={d}>{d}</p>
                  ))}
                </div>
              )}
            </div>

            {/* Selected CLB LUT Editor inside Challenge */}
            {selectedBlock && selectedBlock.type === 'LUT' && (
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-amber-400">
                    {selectedBlock.label} · {identifyLutFunction(selectedBlock.lutBits)}
                  </span>
                  {!selectedBlock.label.startsWith('STAGE_') && (
                    <button
                      type="button"
                      onClick={() => {
                        setRawChallengeFabric((prev) => ({
                          ...prev,
                          routes: prev.routes.filter(
                            (r) =>
                              r.from.blockId !== selectedBlock.id &&
                              r.to.blockId !== selectedBlock.id,
                          ),
                          blocks: {
                            ...prev.blocks,
                            [coordKey(selectedBlock.row, selectedBlock.col)]: {
                              ...selectedBlock,
                              type: 'EMPTY',
                              active: false,
                            },
                          },
                        }));
                        setSelectedId(null);
                      }}
                      className="text-slate-400 hover:text-red-400"
                      title="Remove CLB"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5 font-mono text-xs">
                  {selectedBlock.lutBits.map((bit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleSelectedLutBit(idx)}
                      className={`rounded border py-1.5 ${
                        bit === 1
                          ? 'border-amber-500/50 bg-amber-950/40 text-amber-200'
                          : 'border-slate-800 bg-[#06080D] text-slate-400'
                      }`}
                    >
                      <div className="text-[10px] text-slate-500">
                        {(idx >> 1) & 1}
                        {idx & 1}
                      </div>
                      <div className="font-bold">{bit}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-1 font-mono text-[10px]">
                  {(['AND', 'OR', 'XOR', 'NAND'] as const).map((fn) => (
                    <button
                      key={fn}
                      type="button"
                      onClick={() => setSelectedLutPreset(fn)}
                      className="rounded border border-slate-800 bg-[#06080D] px-2 py-1 text-slate-300 hover:text-white"
                    >
                      Set {fn}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Verification Truth Table */}
            {verification && verification.rows.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
                <div className="mb-2 font-mono text-xs text-slate-300">
                  Truth Table Check ({verification.passedRows}/{verification.totalRows})
                </div>
                <div className="max-h-56 overflow-y-auto">
                  <table className="w-full text-left font-mono text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-1.5">Inputs</th>
                        <th className="py-1.5">Expected</th>
                        <th className="py-1.5">Actual</th>
                        <th className="py-1.5">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {verification.rows.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-800/50">
                          <td className="py-1 text-slate-300">
                            {Object.entries(row.inputs)
                              .map(([k, v]) => `${k}=${v}`)
                              .join(' ')}
                          </td>
                          <td className="py-1 text-sky-300">
                            {Object.entries(row.expected)
                              .map(([k, v]) => `${k}=${v}`)
                              .join(' ')}
                          </td>
                          <td className="py-1 text-amber-300">
                            {Object.entries(row.actual)
                              .map(([k, v]) => `${k}=${v}`)
                              .join(' ')}
                          </td>
                          <td className="py-1">
                            <span className={row.pass ? 'text-emerald-400' : 'text-red-400'}>
                              {row.pass ? 'PASS' : 'FAIL'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
