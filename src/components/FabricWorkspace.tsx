import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cable,
  Clock,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sliders,
  Trash2,
  Zap,
} from 'lucide-react';
import { useFpga } from '../context/FpgaContext';
import { generateLutTruthTable, identifyLutFunction, LUT_PRESETS } from '../fpga/logic';
import { getActiveRoutingMetrics } from '../fpga/router';
import type { BlockType, FabricBlock, GridCoord, PinRef, PresetName } from '../fpga/types';

type WorkspaceMode = 'EXPLORE' | 'CONFIGURE' | 'SIMULATE';

const PRESET_LIST: { id: PresetName; label: string }[] = [
  { id: 'AND', label: 'AND' },
  { id: 'OR', label: 'OR' },
  { id: 'XOR', label: 'XOR' },
  { id: 'NAND', label: 'NAND' },
  { id: 'NOR', label: 'NOR' },
  { id: 'HALF_ADDER', label: 'Half Adder' },
  { id: 'FULL_ADDER', label: 'Full Adder' },
  { id: 'TWO_BIT_ADDER', label: '2-bit Adder' },
  { id: 'CUSTOM', label: 'Custom Circuit' },
];

const PALETTE_ITEMS: { type: BlockType; label: string; summary: string }[] = [
  { type: 'LUT', label: 'LUT (2-In)', summary: '4-bit programmable truth table' },
  { type: 'FF', label: 'Flip-Flop', summary: 'Edge-triggered D register' },
  { type: 'INPUT', label: 'Input Pad', summary: 'Binary toggle switch' },
  { type: 'OUTPUT', label: 'Output Pad', summary: 'LED probe & pin' },
  { type: 'AND', label: 'AND Gate', summary: 'Dedicated 2-input AND' },
  { type: 'XOR', label: 'XOR Gate', summary: 'Dedicated 2-input XOR' },
  { type: 'INV', label: 'Inverter', summary: 'Single-input NOT gate' },
];

const CELL_SIZE = 72; // SVG coordinate space per cell (8 * 72 = 576)
const GRID_PX = CELL_SIZE * 8;

function cellCenter(coord: GridCoord): { x: number; y: number } {
  return {
    x: coord.col * CELL_SIZE + CELL_SIZE / 2,
    y: coord.row * CELL_SIZE + CELL_SIZE / 2,
  };
}

function pinSvgPos(block: FabricBlock, pin: 'inA' | 'inB' | 'out'): { x: number; y: number } {
  const cx = block.col * CELL_SIZE + CELL_SIZE / 2;
  const cy = block.row * CELL_SIZE + CELL_SIZE / 2;
  if (pin === 'out') return { x: cx + 26, y: cy };
  if (pin === 'inA') return { x: cx - 26, y: cy - 11 };
  return { x: cx - 26, y: cy + 11 };
}

function buildRouteSvgPoints(
  fromBlock: FabricBlock,
  toBlock: FabricBlock,
  toPin: 'inA' | 'inB',
  path: GridCoord[],
): string {
  const start = pinSvgPos(fromBlock, 'out');
  const end = pinSvgPos(toBlock, toPin);
  if (path.length <= 2) {
    const midX = (start.x + end.x) / 2;
    return `${start.x},${start.y} ${midX},${start.y} ${midX},${end.y} ${end.x},${end.y}`;
  }
  const pts: string[] = [`${start.x},${start.y}`];
  for (let i = 1; i < path.length - 1; i++) {
    const c = cellCenter(path[i]);
    pts.push(`${c.x},${c.y}`);
  }
  const lastMid = cellCenter(path[path.length - 1]);
  pts.push(`${lastMid.x - 28},${end.y}`);
  pts.push(`${end.x},${end.y}`);
  return pts.join(' ');
}

export const FabricWorkspace: React.FC = () => {
  const {
    fabric,
    evaluation,
    selectedBlockId,
    setSelectedBlockId,
    routeError,
    clearRouteError,
    setPreset,
    toggleInput,
    placeBlock,
    clearBlock,
    updateLutBit,
    setLutBits,
    toggleBlockFF,
    connectPins,
    removeRoute,
    stepClock,
  } = useFpga();

  const [mode, setMode] = useState<WorkspaceMode>('SIMULATE');
  const [paletteTool, setPaletteTool] = useState<BlockType>('LUT');
  const [draggingTool, setDraggingTool] = useState<BlockType | null>(null);
  const [pendingSourcePin, setPendingSourcePin] = useState<PinRef | null>(null);
  const [dragPointerSvg, setDragPointerSvg] = useState<{ x: number; y: number } | null>(null);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);

  // Signal Propagation Playback State
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);
  const [speedMs, setSpeedMs] = useState<number>(650);

  const svgRef = useRef<SVGSVGElement>(null);

  const routingMetrics = useMemo(() => getActiveRoutingMetrics(fabric), [fabric]);

  const blockById = useMemo(() => {
    const map = new Map<string, FabricBlock>();
    for (const b of Object.values(fabric.blocks)) {
      map.set(b.id, b);
    }
    return map;
  }, [fabric.blocks]);

  const selectedBlock = useMemo(() => {
    if (!selectedBlockId) return undefined;
    return blockById.get(selectedBlockId);
  }, [blockById, selectedBlockId]);

  const inputBlocks = useMemo(
    () =>
      Object.values(fabric.blocks)
        .filter((b) => b.type === 'INPUT')
        .sort((a, b) => a.row - b.row || a.col - b.col),
    [fabric.blocks],
  );

  const outputBlocks = useMemo(
    () =>
      Object.values(fabric.blocks)
        .filter((b) => b.type === 'OUTPUT')
        .sort((a, b) => a.row - b.row || a.col - b.col),
    [fabric.blocks],
  );

  // Signal propagation timer
  const steps = evaluation.steps;
  useEffect(() => {
    if (activeStepIdx >= steps.length) {
      setActiveStepIdx(steps.length > 0 ? steps.length - 1 : -1);
      setIsTransmitting(false);
    }
  }, [activeStepIdx, steps.length]);

  useEffect(() => {
    if (!isTransmitting || isPaused || steps.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => {
        if (prev + 1 >= steps.length) {
          setIsTransmitting(false);
          return steps.length - 1;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isTransmitting, isPaused, speedMs, steps.length]);

  const startTransmit = () => {
    if (steps.length === 0) return;
    setMode('SIMULATE');
    setActiveStepIdx(0);
    setIsPaused(false);
    setIsTransmitting(true);
  };

  const stepTransmit = () => {
    if (steps.length === 0) return;
    setMode('SIMULATE');
    setIsTransmitting(true);
    setIsPaused(true);
    setActiveStepIdx((prev) => (prev + 1 >= steps.length ? 0 : prev + 1));
  };

  const currentPropStep =
    activeStepIdx >= 0 && activeStepIdx < steps.length ? steps[activeStepIdx] : null;

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * GRID_PX,
      y: ((clientY - rect.top) / rect.height) * GRID_PX,
    };
  };

  const handleCellClick = (block: FabricBlock) => {
    setSelectedBlockId(block.id);
    if (mode === 'SIMULATE' && block.type === 'INPUT') {
      toggleInput(block.row, block.col);
      return;
    }
    if (mode === 'CONFIGURE' && block.type === 'EMPTY' && !pendingSourcePin) {
      placeBlock(block.row, block.col, paletteTool);
    }
  };

  const handlePinMouseDown = (e: React.MouseEvent, block: FabricBlock, pin: 'inA' | 'inB' | 'out') => {
    e.stopPropagation();
    if (mode !== 'CONFIGURE') return;
    if (pin === 'out') {
      setPendingSourcePin({ blockId: block.id, pin: 'out' });
      const pt = toSvgCoords(e.clientX, e.clientY);
      if (pt) setDragPointerSvg(pt);
    } else if (pendingSourcePin) {
      connectPins(pendingSourcePin, { blockId: block.id, pin });
      setPendingSourcePin(null);
      setDragPointerSvg(null);
    }
  };

  const handlePinMouseUp = (e: React.MouseEvent, block: FabricBlock, pin: 'inA' | 'inB' | 'out') => {
    e.stopPropagation();
    if (mode !== 'CONFIGURE' || !pendingSourcePin) return;
    if (pin === 'inA' || pin === 'inB') {
      connectPins(pendingSourcePin, { blockId: block.id, pin });
      setPendingSourcePin(null);
      setDragPointerSvg(null);
    }
  };

  const activeRouteIds = useMemo(() => {
    if (!currentPropStep) return new Set<string>();
    const set = new Set<string>();
    for (let i = 0; i <= activeStepIdx; i++) {
      const s = steps[i];
      if (s?.routeId) set.add(s.routeId);
    }
    return set;
  }, [activeStepIdx, currentPropStep, steps]);

  return (
    <section
      id="fabric-workspace"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        {/* Header & Mode Switcher */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-amber-400">02. Interactive FPGA Fabric</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              Build &amp; Simulate Your Own Configuration
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              An 8×8 grid of configurable logic blocks and switch matrices. Switch modes to inspect, place and wire new hardware, or transmit live signals along the active routing graph.
            </p>
          </div>

          {/* 3-Mode Segmented Control */}
          <div
            role="tablist"
            aria-label="Fabric workspace mode"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B0F17] p-1 self-start"
          >
            {(
              [
                { id: 'EXPLORE', label: 'Explore', Icon: Eye },
                { id: 'CONFIGURE', label: 'Configure', Icon: Sliders },
                { id: 'SIMULATE', label: 'Simulate', Icon: Activity },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={mode === id}
                type="button"
                onClick={() => {
                  setMode(id);
                  setPendingSourcePin(null);
                  setDragPointerSvg(null);
                }}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Preset Selector Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-[#0B0F17] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-2 font-mono text-xs text-slate-400">Circuit Presets:</span>
            {PRESET_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPreset(p.id);
                  setActiveStepIdx(-1);
                  setIsTransmitting(false);
                }}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  fabric.preset === p.id
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 font-mono text-xs text-slate-400 tabular-nums">
            <span>Active Routes: {routingMetrics.routeCount}</span>
            <span aria-hidden="true">·</span>
            <span>Track Segments: {routingMetrics.trackSegments}</span>
            <span aria-hidden="true">·</span>
            <span>Clock Cycle: {fabric.clockCount}</span>
          </div>
        </div>

        {/* Route Validation Feedback */}
        {routeError && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-200"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{routeError}</span>
            </div>
            <button
              type="button"
              onClick={clearRouteError}
              className="font-mono text-[11px] text-red-300 underline hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Split: 8x8 Interactive Fabric Grid + Mode-Specific Control & Inspector Deck */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left / Center 8x8 FPGA Fabric Canvas */}
          <div className="lg:col-span-8">
            <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#080B12] p-3 md:p-5">
              {/* Coordinate Top Header */}
              <div className="mb-2 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>
                  {mode === 'CONFIGURE'
                    ? pendingSourcePin
                      ? 'Select or release on a target InA / InB pin to complete route (Esc to cancel)'
                      : 'Drag a component from the palette or click an empty cell to place; drag from Out pin to In pin to route.'
                    : mode === 'SIMULATE'
                      ? 'Click Input pads to toggle 0/1, step Clock, or Transmit Signal to watch live graph propagation.'
                      : 'Click any block or route to inspect its live configuration and Boolean behavior.'}
                </span>
                {pendingSourcePin && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingSourcePin(null);
                      setDragPointerSvg(null);
                    }}
                    className="rounded bg-slate-800 px-2 py-0.5 text-amber-300 hover:bg-slate-700"
                  >
                    Cancel Route
                  </button>
                )}
              </div>

              {/* Responsive SVG 8x8 Fabric */}
              <div className="relative w-full overflow-x-auto">
                <svg
                  ref={svgRef}
                  data-testid="fpga-fabric-svg"
                  viewBox={`-24 -24 ${GRID_PX + 36} ${GRID_PX + 36}`}
                  className="mx-auto block w-full max-w-[660px] select-none"
                  onMouseMove={(e) => {
                    if (pendingSourcePin) {
                      const pt = toSvgCoords(e.clientX, e.clientY);
                      if (pt) setDragPointerSvg(pt);
                    }
                  }}
                  onMouseUp={() => {
                    if (pendingSourcePin) {
                      // Leave click-to-complete active if user clicked rather than dragged, unless pointer moved far
                    }
                  }}
                >
                  {/* Column & Row Coordinates */}
                  {Array.from({ length: 8 }).map((_, i) => (
                    <g key={`coord-${i}`}>
                      <text
                        x={i * CELL_SIZE + CELL_SIZE / 2}
                        y={-8}
                        textAnchor="middle"
                        className="fill-slate-500 font-mono text-[10px]"
                      >
                        C{i}
                      </text>
                      <text
                        x={-12}
                        y={i * CELL_SIZE + CELL_SIZE / 2 + 3}
                        textAnchor="middle"
                        className="fill-slate-500 font-mono text-[10px]"
                      >
                        R{i}
                      </text>
                    </g>
                  ))}

                  {/* Background Routing Channels & Switch Matrices */}
                  {Array.from({ length: 8 }).map((_, r) =>
                    Array.from({ length: 8 }).map((__, c) => (
                      <g key={`track-${r}-${c}`}>
                        <line
                          x1={0}
                          y1={r * CELL_SIZE + CELL_SIZE / 2}
                          x2={GRID_PX}
                          y2={r * CELL_SIZE + CELL_SIZE / 2}
                          stroke="rgba(56, 189, 248, 0.08)"
                          strokeWidth="1"
                        />
                        <line
                          x1={c * CELL_SIZE + CELL_SIZE / 2}
                          y1={0}
                          x2={c * CELL_SIZE + CELL_SIZE / 2}
                          y2={GRID_PX}
                          stroke="rgba(56, 189, 248, 0.08)"
                          strokeWidth="1"
                        />
                        {/* Switch Matrix Diamond at intersection */}
                        {r < 7 && c < 7 && (
                          <rect
                            x={(c + 1) * CELL_SIZE - 4}
                            y={(r + 1) * CELL_SIZE - 4}
                            width={8}
                            height={8}
                            rx={1.5}
                            fill="#0F172A"
                            stroke="rgba(148,163,184,0.22)"
                            strokeWidth="1"
                          />
                        )}
                      </g>
                    )),
                  )}

                  {/* Active Routed Wires */}
                  {fabric.routes.map((r) => {
                    const src = blockById.get(r.from.blockId);
                    const dst = blockById.get(r.to.blockId);
                    if (!src || !dst) return null;
                    const pts = buildRouteSvgPoints(src, dst, r.to.pin as 'inA' | 'inB', r.path);
                    const isHigh = r.signalValue === 1;
                    const isPropagatingNow = currentPropStep?.routeId === r.id;
                    const isVisited = activeRouteIds.has(r.id);
                    const isHovered = hoveredRouteId === r.id;

                    const strokeColor = isPropagatingNow
                      ? '#FBBF24'
                      : isHovered
                        ? '#F87171'
                        : isHigh
                          ? '#F59E0B'
                          : isVisited
                            ? '#38BDF8'
                            : '#0284C7';

                    return (
                      <g
                        key={r.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredRouteId(r.id)}
                        onMouseLeave={() => setHoveredRouteId(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (mode === 'CONFIGURE') removeRoute(r.id);
                        }}
                      >
                        <polyline
                          points={pts}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={12}
                        />
                        <polyline
                          points={pts}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isPropagatingNow || isHigh ? 2.8 : 2}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          opacity={isHigh || isPropagatingNow ? 1 : 0.72}
                        />
                        {isPropagatingNow && (
                          <circle r="4.5" fill="#FDE68A">
                            <animateMotion dur={`${Math.max(0.25, speedMs / 1000)}s`} repeatCount="indefinite" path={`M ${pts.replace(/ /g, ' L ')}`} />
                          </circle>
                        )}
                      </g>
                    );
                  })}

                  {/* Live Dragging Route Preview */}
                  {pendingSourcePin && dragPointerSvg && (() => {
                    const src = blockById.get(pendingSourcePin.blockId);
                    if (!src) return null;
                    const start = pinSvgPos(src, 'out');
                    const midX = (start.x + dragPointerSvg.x) / 2;
                    return (
                      <polyline
                        points={`${start.x},${start.y} ${midX},${start.y} ${midX},${dragPointerSvg.y} ${dragPointerSvg.x},${dragPointerSvg.y}`}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                      />
                    );
                  })()}

                  {/* 8x8 Configurable Logic Cells */}
                  {Object.values(fabric.blocks).map((block) => {
                    const x = block.col * CELL_SIZE + 8;
                    const y = block.row * CELL_SIZE + 8;
                    const w = CELL_SIZE - 16;
                    const h = CELL_SIZE - 16;
                    const isSelected = selectedBlockId === block.id;
                    const isCurrentProp = currentPropStep?.blockId === block.id;
                    const isEmpty = block.type === 'EMPTY';

                    let fill = '#0B0F17';
                    let stroke = 'rgba(148, 163, 184, 0.16)';
                    if (!isEmpty) {
                      if (block.type === 'INPUT' || block.type === 'OUTPUT') {
                        fill = block.outputValue === 1 ? '#064E3B' : '#0F172A';
                        stroke = block.outputValue === 1 ? '#10B981' : '#38BDF8';
                      } else if (block.type === 'FF' || block.useFlipFlop) {
                        fill = '#1E1B4B';
                        stroke = block.outputValue === 1 ? '#A5B4FC' : '#6366F1';
                      } else {
                        fill = block.outputValue === 1 ? '#291D0B' : '#111827';
                        stroke = block.outputValue === 1 ? '#F59E0B' : '#38BDF8';
                      }
                    }

                    if (isSelected) stroke = '#FBBF24';
                    if (isCurrentProp) stroke = '#34D399';

                    return (
                      <g
                        key={block.id}
                        transform={`translate(${x}, ${y})`}
                        className="cursor-pointer"
                        onClick={() => handleCellClick(block)}
                        onDragOver={(e) => {
                          if (mode === 'CONFIGURE') e.preventDefault();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (mode === 'CONFIGURE' && draggingTool) {
                            placeBlock(block.row, block.col, draggingTool);
                            setDraggingTool(null);
                          }
                        }}
                      >
                        <rect
                          width={w}
                          height={h}
                          rx={6}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isSelected || isCurrentProp ? 2.2 : 1.2}
                        />

                        {isEmpty ? (
                          <text
                            x={w / 2}
                            y={h / 2 + 3}
                            textAnchor="middle"
                            className="fill-slate-600 font-mono text-[9px]"
                          >
                            {block.row},{block.col}
                          </text>
                        ) : (
                          <>
                            <text
                              x={w / 2}
                              y={17}
                              textAnchor="middle"
                              className="fill-slate-200 font-mono text-[7.5px] font-semibold"
                            >
                              {block.label.slice(0, 10)}
                            </text>
                            <text
                              x={w / 2}
                              y={31}
                              textAnchor="middle"
                              className="fill-slate-400 font-mono text-[8px]"
                            >
                              {block.type === 'LUT'
                                ? identifyLutFunction(block.lutBits).split(' ')[0]
                                : block.type}
                            </text>
                            <text
                              x={w / 2}
                              y={46}
                              textAnchor="middle"
                              className={`font-mono text-[10px] font-bold ${
                                block.outputValue === 1 ? 'fill-amber-300' : 'fill-slate-400'
                              }`}
                            >
                              {block.type === 'INPUT'
                                ? `IN:${block.inputValue}`
                                : `Q:${block.outputValue}`}
                            </text>

                            {/* Input Pins (left edge) */}
                            {block.type !== 'INPUT' && (
                              <circle
                                cx={2}
                                cy={h / 2 - 11}
                                r={4.5}
                                fill={block.lastInputs.a === 1 ? '#F59E0B' : '#1E293B'}
                                stroke="#38BDF8"
                                strokeWidth={1.2}
                                onMouseDown={(e) => handlePinMouseDown(e, block, 'inA')}
                                onMouseUp={(e) => handlePinMouseUp(e, block, 'inA')}
                              />
                            )}
                            {block.type !== 'INPUT' &&
                              block.type !== 'OUTPUT' &&
                              block.type !== 'INV' &&
                              block.type !== 'FF' && (
                                <circle
                                  cx={2}
                                  cy={h / 2 + 11}
                                  r={4.5}
                                  fill={block.lastInputs.b === 1 ? '#F59E0B' : '#1E293B'}
                                  stroke="#38BDF8"
                                  strokeWidth={1.2}
                                  onMouseDown={(e) => handlePinMouseDown(e, block, 'inB')}
                                  onMouseUp={(e) => handlePinMouseUp(e, block, 'inB')}
                                />
                              )}

                            {/* Output Pin (right edge) */}
                            {block.type !== 'OUTPUT' && (
                              <circle
                                cx={w - 2}
                                cy={h / 2}
                                r={4.8}
                                fill={block.outputValue === 1 ? '#10B981' : '#0F172A'}
                                stroke={
                                  pendingSourcePin?.blockId === block.id ? '#FBBF24' : '#10B981'
                                }
                                strokeWidth={1.5}
                                onMouseDown={(e) => handlePinMouseDown(e, block, 'out')}
                              />
                            )}
                          </>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* Right Deck: Mode-Specific Controls + Signal Propagation Theater + Selected Block Inspector */}
          <div className="space-y-5 lg:col-span-4">
            {/* Signal Propagation Theater (Part V §7) */}
            <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Signal Propagation
                </h3>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {steps.length > 0
                    ? `Step ${Math.min(Math.max(0, activeStepIdx + 1), steps.length)}/${steps.length}`
                    : 'No active nodes'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={startTransmit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Transmit Signal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  disabled={!isTransmitting}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={stepTransmit}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  <span>Step</span>
                </button>
              </div>

              {/* Propagation Speed Selector */}
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-slate-400">Propagation Speed:</span>
                <div className="flex items-center gap-1 rounded-md bg-slate-900 p-0.5">
                  {[
                    { label: 'Slow', ms: 1100 },
                    { label: 'Normal', ms: 650 },
                    { label: 'Fast', ms: 280 },
                  ].map((spd) => (
                    <button
                      key={spd.label}
                      type="button"
                      onClick={() => setSpeedMs(spd.ms)}
                      className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                        speedMs === spd.ms
                          ? 'bg-slate-700 text-amber-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {spd.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Step Readout */}
              <div
                data-testid="propagation-readout"
                className="mt-3 rounded-lg border border-slate-800 bg-[#06080D] p-3 font-mono text-xs"
              >
                {currentPropStep ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-amber-400">
                      <span>{currentPropStep.blockLabel}</span>
                      <span>{currentPropStep.blockId}</span>
                    </div>
                    <div className="text-slate-300">
                      InA = {currentPropStep.inA} · InB = {currentPropStep.inB}
                    </div>
                    <div className="font-semibold text-emerald-400">
                      {currentPropStep.operation}
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">
                    Press Transmit Signal to trace signals along the active routing graph.
                  </p>
                )}
              </div>
            </div>

            {/* SIMULATE MODE: Quick Input Switches + Outputs + Clock */}
            {mode === 'SIMULATE' && (
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Live I/O &amp; Clock Control
                  </h3>
                  <button
                    type="button"
                    onClick={stepClock}
                    className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-950/50 px-2.5 py-1 font-mono text-[11px] text-indigo-200 hover:bg-indigo-900/50"
                  >
                    <Clock className="h-3 w-3" />
                    <span>Clock Pulse</span>
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  <p className="font-mono text-[11px] text-slate-400">Binary Inputs</p>
                  <div className="grid grid-cols-2 gap-2">
                    {inputBlocks.map((inp) => (
                      <button
                        key={inp.id}
                        type="button"
                        onClick={() => toggleInput(inp.row, inp.col)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs transition-colors ${
                          inp.inputValue === 1
                            ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                            : 'border-slate-800 bg-[#06080D] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span>{inp.label}</span>
                        <span className="font-bold">{inp.inputValue}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="font-mono text-[11px] text-slate-400">Circuit Outputs</p>
                  <div className="grid grid-cols-2 gap-2">
                    {outputBlocks.map((out) => (
                      <div
                        key={out.id}
                        data-testid={`fabric-out-${out.label}`}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs ${
                          out.outputValue === 1
                            ? 'border-amber-500/50 bg-amber-950/30 text-amber-200'
                            : 'border-slate-800 bg-[#06080D] text-slate-400'
                        }`}
                      >
                        <span>{out.label}</span>
                        <span className="font-bold">{out.outputValue}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CONFIGURE MODE: Component Palette + Active Routes */}
            {mode === 'CONFIGURE' && (
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Component Palette (Drag or Click Grid)
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {PALETTE_ITEMS.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      draggable
                      onDragStart={() => setDraggingTool(item.type)}
                      onDragEnd={() => setDraggingTool(null)}
                      onClick={() => setPaletteTool(item.type)}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        paletteTool === item.type
                          ? 'border-amber-500/60 bg-amber-950/30 text-amber-100'
                          : 'border-slate-800 bg-[#06080D] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-mono text-xs font-semibold">{item.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{item.summary}</div>
                    </button>
                  ))}
                </div>

                {/* Route List */}
                <div className="mt-4 border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                    <span>
                      <Cable className="mr-1 inline h-3 w-3" />
                      Active Routes ({fabric.routes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreset(fabric.preset === 'CUSTOM' ? 'HALF_ADDER' : fabric.preset)}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                  <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                    {fabric.routes.map((r) => {
                      const s = blockById.get(r.from.blockId);
                      const d = blockById.get(r.to.blockId);
                      return (
                        <div
                          key={r.id}
                          className="flex items-center justify-between rounded border border-slate-800 bg-[#06080D] px-2.5 py-1.5 font-mono text-[11px] text-slate-300"
                        >
                          <span className="truncate">
                            {s?.label ?? r.from.blockId} → {d?.label ?? r.to.blockId}.{r.to.pin}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeRoute(r.id)}
                            aria-label={`Remove route ${r.id}`}
                            className="ml-2 text-slate-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Selected Block Inspector & Live LUT Editor (all modes) */}
            {selectedBlock && (
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div>
                    <div className="font-mono text-xs font-semibold text-amber-400">
                      {selectedBlock.id} · {selectedBlock.label}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      Type: {selectedBlock.type} · Coord R{selectedBlock.row}C{selectedBlock.col}
                    </div>
                  </div>
                  {selectedBlock.type !== 'EMPTY' && (
                    <button
                      type="button"
                      onClick={() => clearBlock(selectedBlock.row, selectedBlock.col)}
                      className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-red-500/60 hover:text-red-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                {selectedBlock.type === 'LUT' && (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">LUT Memory Bits:</span>
                      <span className="font-mono text-sky-300">
                        {identifyLutFunction(selectedBlock.lutBits)}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {generateLutTruthTable(selectedBlock.lutBits).map((row) => (
                        <button
                          key={row.index}
                          type="button"
                          onClick={() =>
                            updateLutBit(selectedBlock.row, selectedBlock.col, row.index)
                          }
                          className={`rounded border py-2 text-center font-mono text-xs transition-colors ${
                            row.out === 1
                              ? 'border-amber-500/50 bg-amber-950/40 text-amber-200'
                              : 'border-slate-800 bg-[#06080D] text-slate-400'
                          }`}
                        >
                          <div className="text-[10px] text-slate-500">{row.address}</div>
                          <div className="font-bold">{row.out}</div>
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {(['AND', 'OR', 'XOR', 'NAND', 'NOR'] as const).map((fn) => (
                        <button
                          key={fn}
                          type="button"
                          onClick={() =>
                            setLutBits(selectedBlock.row, selectedBlock.col, LUT_PRESETS[fn])
                          }
                          className="rounded border border-slate-800 bg-[#06080D] px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-sky-500/50 hover:text-white"
                        >
                          {fn}
                        </button>
                      ))}
                    </div>

                    <label className="flex cursor-pointer items-center justify-between rounded border border-slate-800 bg-[#06080D] px-3 py-2 text-xs text-slate-300">
                      <span>Enable Output Flip-Flop</span>
                      <input
                        type="checkbox"
                        checked={selectedBlock.useFlipFlop}
                        onChange={() => toggleBlockFF(selectedBlock.row, selectedBlock.col)}
                        className="h-4 w-4 accent-amber-500"
                      />
                    </label>
                  </div>
                )}

                {selectedBlock.type === 'INPUT' && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => toggleInput(selectedBlock.row, selectedBlock.col)}
                      className="w-full rounded-lg border border-emerald-500/40 bg-emerald-950/30 py-2 font-mono text-xs font-semibold text-emerald-200 hover:bg-emerald-900/40"
                    >
                      Toggle Input Value (Current: {selectedBlock.inputValue})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
