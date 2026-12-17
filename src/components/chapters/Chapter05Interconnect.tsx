import React, { useEffect, useState } from 'react';
import {
  AnimationControls,
  ArchitectureOverviewStrip,
  GoDeeperPanel,
} from '../explainer/ExplainerPrimitives';

const INTERCONNECT_STEPS = [
  {
    title: 'BEFORE · Isolated Logic Blocks',
    caption:
      'Logic Block A computes a valid signal (1), and Logic Block B waits for an input—but right now, nothing connects them. Configuring LUTs alone cannot build a multi-stage circuit.',
  },
  {
    title: '1. Programmable Routing Tracks & Switch Matrix',
    caption:
      'Surrounding every CLB is a grid of fixed copper routing channels (horizontal and vertical wires) meeting at Switch Matrices. Every intersection holds electronic switching transistors.',
  },
  {
    title: '2. Configuration Closes Electronic Switches',
    caption:
      'Wires never physically move inside the silicon. Instead, Amber configuration bits turn specific pass-transistors ON inside the Switch Matrix—bridging Block A’s output wire to Block B’s input track.',
  },
  {
    title: 'AFTER · Active Signal Flow Across the Fabric',
    caption:
      'The signal now travels smoothly in Cyan from Logic Block A, turns through the programmed Switch Matrix, and reaches Logic Block B.',
  },
];

export const Chapter05Interconnect: React.FC = () => {
  const [stepIdx, setStepIdx] = useState(3);
  const [isPlaying, setIsPlaying] = useState(false);
  const [routingExample, setRoutingExample] = useState<'DIRECT' | 'FANOUT'>('DIRECT');

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= INTERCONNECT_STEPS.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2300);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const showTracks = stepIdx >= 1;
  const switchClosed = stepIdx >= 2;
  const signalActive = stepIdx >= 3;

  return (
    <section
      id="chapter-05"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 05 · Programmable Interconnect</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            The logic needs a way to communicate.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Configuring individual Lookup Tables and Flip-Flops is not enough. To build real circuits, signals must travel from one logic block to another—using programmable routing channels and switch matrices rather than moving physical wires.
          </p>
        </div>

        <div className="mt-6">
          <ArchitectureOverviewStrip
            active={['interconnect', 'switch_matrix']}
            caption="Switch Matrices steer signals across fixed metal channels"
          />
        </div>

        {/* BEFORE vs AFTER Comparison Banner */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4">
            <div className="font-mono text-xs font-semibold text-slate-400">BEFORE · Unrouted Fabric</div>
            <p className="mt-1 text-sm text-slate-300">
              Logic Block A and Logic Block B sit on the same die, completely isolated with open electronic switches between them.
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/40 bg-[#0B0F17] p-4">
            <div className="font-mono text-xs font-semibold text-sky-400">AFTER · Active Programmable Route</div>
            <p className="mt-1 text-sm text-slate-300">
              Configuration bits close selected switches inside the Switch Matrix, establishing a directional electrical path from A to B.
            </p>
          </div>
        </div>

        {/* Main Animated Switch Matrix + Preconfigured Routing Switch */}
        <div className="mt-6 rounded-2xl border border-slate-800 bg-[#0B0F17] p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="font-mono text-[11px] font-semibold text-sky-400">
                {INTERCONNECT_STEPS[stepIdx].title}
              </span>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                {INTERCONNECT_STEPS[stepIdx].caption}
              </p>
            </div>

            {/* Small Interactive Demo: Toggle 2 Preconfigured Routing Examples */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#06080D] p-1 self-start">
              <button
                type="button"
                onClick={() => {
                  setRoutingExample('DIRECT');
                  setStepIdx(3);
                  setIsPlaying(false);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  routingExample === 'DIRECT'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Route 1: A → B
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoutingExample('FANOUT');
                  setStepIdx(3);
                  setIsPlaying(false);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  routingExample === 'FANOUT'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Route 2: A → B + C
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-800 bg-[#06080D] p-4">
            <svg
              viewBox="0 0 680 280"
              className="w-full select-none"
              aria-label="Programmable interconnect and switch matrix diagram"
            >
              <defs>
                <marker
                  id="arrow-cyan"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
                </marker>
              </defs>

              {/* Available Inactive Routing Channels (Gray) */}
              {showTracks && (
                <g opacity={0.45}>
                  <line x1={165} y1={95} x2={520} y2={95} stroke="#475569" strokeWidth={2} strokeDasharray="5 5" />
                  <line x1={165} y1={135} x2={520} y2={135} stroke="#475569" strokeWidth={2} strokeDasharray="5 5" />
                  <line x1={340} y1={35} x2={340} y2={245} stroke="#475569" strokeWidth={2} strokeDasharray="5 5" />
                  <line x1={375} y1={35} x2={375} y2={245} stroke="#475569" strokeWidth={2} strokeDasharray="5 5" />
                </g>
              )}

              {/* Logic Block A */}
              <rect x={36} y={55} width={132} height={82} rx={10} fill="#064E3B" stroke="#10B981" strokeWidth={2} />
              <text x={102} y={84} textAnchor="middle" className="fill-emerald-200 font-mono text-xs font-bold">
                Logic Block A
              </text>
              <text x={102} y={104} textAnchor="middle" className="fill-slate-200 font-mono text-[10px]">
                LUT Output = 1
              </text>
              <circle cx={168} cy={95} r={5} fill="#10B981" />

              {/* Switch Matrix Box */}
              <g className={showTracks ? 'opacity-100' : 'opacity-20'}>
                <rect
                  x={292}
                  y={64}
                  width={116}
                  height={116}
                  rx={12}
                  fill="#0B0F17"
                  stroke={switchClosed ? '#F59E0B' : '#475569'}
                  strokeWidth={switchClosed ? 2.2 : 1.5}
                />
                <text x={350} y={54} textAnchor="middle" className="fill-amber-300 font-mono text-[10px] font-semibold">
                  SWITCH MATRIX
                </text>
                {/* Pass-transistor switch nodes inside matrix */}
                {[95, 135].map((sy) =>
                  [324, 375].map((sx) => (
                    <circle
                      key={`sw-node-${sx}-${sy}`}
                      cx={sx}
                      cy={sy}
                      r={4.5}
                      fill={switchClosed ? '#F59E0B' : '#1E293B'}
                      stroke="#64748B"
                    />
                  )),
                )}
                {switchClosed && (
                  <text x={350} y={168} textAnchor="middle" className="fill-amber-300 font-mono text-[9px]">
                    Switches Closed
                  </text>
                )}
              </g>

              {/* Logic Block B (Target 1) */}
              <rect
                x={512}
                y={55}
                width={136}
                height={82}
                rx={10}
                fill={signalActive ? '#064E3B' : '#0F172A'}
                stroke={signalActive ? '#10B981' : '#475569'}
                strokeWidth={2}
              />
              <text x={580} y={84} textAnchor="middle" className="fill-slate-100 font-mono text-xs font-bold">
                Logic Block B
              </text>
              <text x={580} y={104} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">
                {signalActive ? 'Receiving In = 1' : 'Waiting (No Route)'}
              </text>
              <circle cx={512} cy={95} r={5} fill={signalActive ? '#38BDF8' : '#475569'} />

              {/* Logic Block C (Target 2 shown dimmed unless Route 2 Fan-out active) */}
              <g className={routingExample === 'FANOUT' ? 'opacity-100' : 'opacity-35'}>
                <rect
                  x={512}
                  y={175}
                  width={136}
                  height={76}
                  rx={10}
                  fill={routingExample === 'FANOUT' && signalActive ? '#064E3B' : '#0F172A'}
                  stroke={routingExample === 'FANOUT' && signalActive ? '#10B981' : '#475569'}
                  strokeWidth={1.8}
                />
                <text x={580} y={205} textAnchor="middle" className="fill-slate-100 font-mono text-xs font-bold">
                  Logic Block C
                </text>
                <text x={580} y={225} textAnchor="middle" className="fill-slate-300 font-mono text-[10px]">
                  {routingExample === 'FANOUT' && signalActive ? 'Carry Branch = 1' : 'Carry / Aux Block'}
                </text>
                <circle cx={512} cy={213} r={5} fill={routingExample === 'FANOUT' && signalActive ? '#38BDF8' : '#475569'} />
              </g>

              {/* Active Programmed Signal Path (Cyan + Animated Signal Direction Pulse) */}
              {switchClosed && (
                <g>
                  <path
                    d="M 173 95 L 504 95"
                    fill="none"
                    stroke={signalActive ? '#38BDF8' : '#F59E0B'}
                    strokeWidth={3}
                    markerEnd={signalActive ? 'url(#arrow-cyan)' : undefined}
                  />
                  {signalActive && (
                    <circle r={5} fill="#7DD3FC">
                      <animateMotion dur="1.4s" repeatCount="indefinite" path="M 173 95 L 504 95" />
                    </circle>
                  )}

                  {routingExample === 'FANOUT' && (
                    <>
                      <path
                        d="M 375 95 L 375 213 L 504 213"
                        fill="none"
                        stroke={signalActive ? '#38BDF8' : '#F59E0B'}
                        strokeWidth={3}
                        markerEnd={signalActive ? 'url(#arrow-cyan)' : undefined}
                      />
                      {signalActive && (
                        <circle r={5} fill="#7DD3FC">
                          <animateMotion
                            dur="1.6s"
                            repeatCount="indefinite"
                            path="M 375 95 L 375 213 L 504 213"
                          />
                        </circle>
                      )}
                    </>
                  )}
                </g>
              )}
            </svg>

            {/* Persistent Routing Legend */}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800/80 pt-3 font-mono text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-5 border-t-2 border-dashed border-slate-500" />
                <span>Available Routing</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-5 border-t-2 border-sky-400" />
                <span className="text-sky-300">Active Routing</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-sky-300">→</span>
                <span>Signal Direction</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="text-amber-300">Closed Switch Bit</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-700" />
                <span>Inactive Connection</span>
              </span>
            </div>
          </div>

          <div className="mt-4">
            <AnimationControls
              isPlaying={isPlaying}
              onTogglePlay={() => {
                if (!isPlaying && stepIdx >= INTERCONNECT_STEPS.length - 1) setStepIdx(0);
                setIsPlaying((v) => !v);
              }}
              onStepForward={() => {
                setIsPlaying(false);
                setStepIdx((s) => (s + 1) % INTERCONNECT_STEPS.length);
              }}
              onReplay={() => {
                setStepIdx(0);
                setIsPlaying(true);
              }}
              currentStep={stepIdx}
              totalSteps={INTERCONNECT_STEPS.length}
              stepLabel={INTERCONNECT_STEPS[stepIdx].title}
            />
          </div>

          <GoDeeperPanel title="How switch matrices work without moving physical wires">
            Every wire segment in an FPGA is fabricated permanently in metal layers on the silicon wafer. Programmable switch matrices place tiny CMOS pass transistors and buffered multiplexers at track intersections. Loading configuration SRAM turns specific transistors ON (low resistance) or OFF (open circuit), steering signals along any desired path across the chip.
          </GoDeeperPanel>
        </div>
      </div>
    </section>
  );
};
