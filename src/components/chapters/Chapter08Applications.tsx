import React from 'react';

interface ApplicationCard {
  domain: string;
  problem: string;
  whyFpga: string;
  diagram: React.ReactNode;
}

const APPLICATIONS: ApplicationCard[] = [
  {
    domain: 'Aerospace & Avionics',
    problem:
      'Deep-space probes and aircraft fly for decades in environments where hardware cannot be physically swapped—yet mission protocols, radar filters, and fault recovery rules evolve after launch.',
    whyFpga:
      'Engineers can upload verified configuration bitstreams remotely to update sensor pipelines or mitigate radiation upsets while retaining deterministic cycle-accurate hardware timing.',
    diagram: (
      <svg viewBox="0 0 220 72" className="w-full select-none" aria-hidden="true">
        <rect x={12} y={18} width={56} height={36} rx={5} fill="#0F172A" stroke="#38BDF8" />
        <text x={40} y={40} textAnchor="middle" className="fill-sky-300 font-mono text-[9px]">RADAR</text>
        <line x1={68} y1={36} x2={112} y2={36} stroke="#38BDF8" strokeWidth={1.8} />
        <rect x={112} y={14} width={92} height={44} rx={6} fill="#064E3B" stroke="#10B981" />
        <text x={158} y={33} textAnchor="middle" className="fill-emerald-200 font-mono text-[9px] font-bold">FPGA BUS</text>
        <text x={158} y={47} textAnchor="middle" className="fill-amber-300 font-mono text-[8px]">Re-flashable</text>
      </svg>
    ),
  },
  {
    domain: 'Telecommunications',
    problem:
      'Cell towers and optical backbone routers must forward millions of packets per second at sub-microsecond latency, even as 5G/6G modulation standards keep changing.',
    whyFpga:
      'FPGAs wire custom parallel packet parsers directly in silicon instead of queuing through a CPU—and carriers update bitstream profiles in the field when standards update.',
    diagram: (
      <svg viewBox="0 0 220 72" className="w-full select-none" aria-hidden="true">
        {[18, 36, 54].map((y, idx) => (
          <g key={y}>
            <line x1={12} y1={y} x2={100} y2={y} stroke="#38BDF8" strokeWidth={1.6} />
            <rect x={100} y={y - 7} width={54} height={14} rx={3} fill="#064E3B" stroke="#10B981" />
            <text x={127} y={y + 3} textAnchor="middle" className="fill-emerald-200 font-mono text-[7.5px]">
              CH {idx + 1}
            </text>
            <line x1={154} y1={y} x2={208} y2={y} stroke="#10B981" strokeWidth={1.6} />
          </g>
        ))}
      </svg>
    ),
  },
  {
    domain: 'Robotics & Control Systems',
    problem:
      'Multi-joint industrial arms and drones read encoders, inertial sensors, and vision cameras simultaneously, needing guaranteed microsecond motor-torque updates with zero OS jitter.',
    whyFpga:
      'Each motor control loop runs in its own dedicated spatial CLB pipeline in parallel, delivering deterministic timing without software interrupt contention.',
    diagram: (
      <svg viewBox="0 0 220 72" className="w-full select-none" aria-hidden="true">
        <rect x={14} y={14} width={60} height={44} rx={5} fill="#0F172A" stroke="#38BDF8" />
        <text x={44} y={39} textAnchor="middle" className="fill-sky-200 font-mono text-[8.5px]">SENSORS</text>
        <path d="M 74 26 L 130 26" stroke="#38BDF8" strokeWidth={1.6} />
        <path d="M 130 46 L 74 46" stroke="#10B981" strokeWidth={1.6} />
        <rect x={130} y={14} width={76} height={44} rx={5} fill="#064E3B" stroke="#10B981" />
        <text x={168} y={33} textAnchor="middle" className="fill-emerald-200 font-mono text-[8.5px]">PID LOOPS</text>
        <text x={168} y={47} textAnchor="middle" className="fill-amber-300 font-mono text-[8px]">1-Cycle Sync</text>
      </svg>
    ),
  },
  {
    domain: 'Scientific Instrumentation',
    problem:
      'Particle detectors and radio telescopes generate terabits of raw sensor snapshots every second—far too much data to record onto disk or send over a standard network.',
    whyFpga:
      'Programmable trigger hardware inspects live waveforms at full sensor speed, discarding background noise in nanoseconds and updating trigger rules between experiments.',
    diagram: (
      <svg viewBox="0 0 220 72" className="w-full select-none" aria-hidden="true">
        <polyline
          points="12,48 36,48 48,18 62,56 76,34 102,34"
          fill="none"
          stroke="#38BDF8"
          strokeWidth={1.8}
        />
        <rect x={110} y={16} width={96} height={40} rx={6} fill="#0F172A" stroke="#F59E0B" />
        <text x={158} y={34} textAnchor="middle" className="fill-amber-300 font-mono text-[8.5px]">TRIGGER FILTER</text>
        <text x={158} y={47} textAnchor="middle" className="fill-emerald-300 font-mono text-[8px]">Keep Events</text>
      </svg>
    ),
  },
  {
    domain: 'Signal Processing',
    problem:
      'Medical ultrasound, software-defined radio, and sonar demand thousands of multiply-accumulate math operations per sample at strict real-time throughput.',
    whyFpga:
      'Engineers lay out wide parallel filter pipelines tailored to exact bit widths, achieving high throughput per watt without waiting on instruction fetch cycles.',
    diagram: (
      <svg viewBox="0 0 220 72" className="w-full select-none" aria-hidden="true">
        {[18, 76, 134].map((x, idx) => (
          <g key={x}>
            <rect x={x} y={18} width={44} height={36} rx={5} fill="#064E3B" stroke="#10B981" />
            <text x={x + 22} y={39} textAnchor="middle" className="fill-emerald-200 font-mono text-[8.5px]">
              TAP {idx + 1}
            </text>
            {idx < 2 && <line x1={x + 44} y1={36} x2={x + 58} y2={36} stroke="#38BDF8" strokeWidth={1.8} />}
          </g>
        ))}
      </svg>
    ),
  },
  {
    domain: 'Hardware Prototyping',
    problem:
      'Fabricating a custom fixed silicon chip (ASIC) costs millions of dollars and months of wafer turnaround—one wiring mistake means starting over.',
    whyFpga:
      'Chip architects map their proposed processor or accelerator onto an array of FPGAs first, running real operating systems and fixing bugs in hours by regenerating a bitstream.',
    diagram: (
      <svg viewBox="0 0 220 72" className="w-full select-none" aria-hidden="true">
        <rect x={14} y={16} width={74} height={40} rx={5} fill="#0F172A" stroke="#F59E0B" />
        <text x={51} y={34} textAnchor="middle" className="fill-amber-300 font-mono text-[8.5px]">RTL TEST</text>
        <text x={51} y={47} textAnchor="middle" className="fill-slate-400 font-mono text-[8px]">FPGA Emul</text>
        <line x1={88} y1={36} x2={126} y2={36} stroke="#38BDF8" strokeWidth={1.8} />
        <rect x={126} y={16} width={80} height={40} rx={5} fill="#064E3B" stroke="#10B981" />
        <text x={166} y={34} textAnchor="middle" className="fill-emerald-200 font-mono text-[8.5px]">VERIFIED</text>
        <text x={166} y={47} textAnchor="middle" className="fill-slate-300 font-mono text-[8px]">Tape-Out Ready</text>
      </svg>
    ),
  },
];

export const Chapter08Applications: React.FC = () => {
  return (
    <section
      id="chapter-08"
      className="scroll-mt-20 border-b border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-amber-400">Chapter 08 · Why Does This Matter?</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
            One architecture. Many possible applications.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Because FPGAs combine parallel custom hardware speed with post-manufacturing reconfigurability, engineers deploy them wherever standard CPUs are too slow or unpredictable—and fixed custom silicon is too rigid.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {APPLICATIONS.map((app) => (
            <article
              key={app.domain}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0B0F17] p-6"
            >
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-100">{app.domain}</h3>

                <div className="mt-4 space-y-3 text-xs leading-relaxed">
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-slate-400">
                      Problem Solved
                    </div>
                    <p className="mt-1 text-slate-300">{app.problem}</p>
                  </div>
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-emerald-400">
                      Why Configurable Hardware Helps
                    </div>
                    <p className="mt-1 text-slate-300">{app.whyFpga}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-slate-800 bg-[#06080D] p-3">
                {app.diagram}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
