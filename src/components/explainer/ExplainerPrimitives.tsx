import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';

export type ArchComponentId =
  | 'clb'
  | 'lut'
  | 'ff'
  | 'interconnect'
  | 'switch_matrix'
  | 'io'
  | 'clock';

const ARCH_ITEMS: { id: ArchComponentId; label: string }[] = [
  { id: 'clb', label: 'CLBs' },
  { id: 'lut', label: 'Lookup Tables' },
  { id: 'ff', label: 'Flip-Flops' },
  { id: 'interconnect', label: 'Interconnect' },
  { id: 'switch_matrix', label: 'Switch Matrix' },
  { id: 'io', label: 'I/O Blocks' },
  { id: 'clock', label: 'Clock Tree' },
];

export const ColorLegend: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 ${className}`}
    aria-label="Diagram color legend"
  >
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" aria-hidden="true" />
      <span>
        <strong className="font-medium text-emerald-300">Green</strong> · Active Logic
      </span>
    </span>
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" aria-hidden="true" />
      <span>
        <strong className="font-medium text-sky-300">Cyan</strong> · Signal &amp; Routing
      </span>
    </span>
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" aria-hidden="true" />
      <span>
        <strong className="font-medium text-amber-300">Amber</strong> · Configuration Change
      </span>
    </span>
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-sm bg-slate-600" aria-hidden="true" />
      <span>
        <strong className="font-medium text-slate-300">Gray</strong> · Inactive Resource
      </span>
    </span>
  </div>
);

export const GoDeeperPanel: React.FC<{
  label?: string;
  title?: string;
  children: React.ReactNode;
}> = ({ label = 'Go Deeper', title, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B0F17]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-slate-200 transition-colors hover:text-white"
      >
        <span className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-amber-400">{label}</span>
          {title && <span className="text-slate-400">· {title}</span>}
        </span>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>
      {open && (
        <div className="border-t border-slate-800/80 px-4 py-3.5 text-sm leading-relaxed text-slate-300">
          {children}
        </div>
      )}
    </div>
  );
};

export const AnimationControls: React.FC<{
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReplay: () => void;
  currentStep: number;
  totalSteps: number;
  stepLabel?: string;
}> = ({
  isPlaying,
  onTogglePlay,
  onStepForward,
  onReplay,
  currentStep,
  totalSteps,
  stepLabel,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B0F17] px-4 py-3">
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onTogglePlay}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        <span>{isPlaying ? 'Pause' : 'Play'}</span>
      </button>
      <button
        type="button"
        onClick={onStepForward}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
      >
        <SkipForward className="h-3.5 w-3.5 text-sky-400" />
        <span>Step Forward</span>
      </button>
      <button
        type="button"
        onClick={onReplay}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#06080D] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap shrink-0"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Replay</span>
      </button>
    </div>
    <div className="flex items-center gap-3 font-mono text-xs text-slate-400 tabular-nums">
      {stepLabel && <span className="text-slate-300">{stepLabel}</span>}
      <span>
        Step {currentStep + 1} / {totalSteps}
      </span>
    </div>
  </div>
);

export const ArchitectureOverviewStrip: React.FC<{
  active: ArchComponentId | ArchComponentId[];
  caption?: string;
}> = ({ active, caption }) => {
  const activeSet = new Set(Array.isArray(active) ? active : [active]);
  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B0F17] px-4 py-3">
      <div className="flex flex-col gap-2">
        <div className="text-xs text-slate-400">
          <span className="font-mono text-[11px] text-slate-300">Chip Architecture Context</span>
          {caption && <span className="ml-2 text-slate-500">· {caption}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          {ARCH_ITEMS.map((item) => {
            const isHighlighted = activeSet.has(item.id);
            return (
              <span
                key={item.id}
                className={`rounded px-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  isHighlighted
                    ? 'border border-emerald-500/50 bg-emerald-950/50 font-semibold text-emerald-300'
                    : 'text-slate-600'
                }`}
              >
                {item.label}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
