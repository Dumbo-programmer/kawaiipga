import React, { useState } from 'react';
import { Award, Binary, Box, Code2, Cpu } from 'lucide-react';
import { FabricWorkspace } from './FabricWorkspace';
import { Fpga3DExplorer } from './Fpga3DExplorer';
import { BitstreamVisualizer } from './BitstreamVisualizer';
import { HdlSynthesizer } from './HdlSynthesizer';
import { HardwareChallenge } from './HardwareChallenge';

type LabTab = 'fabric' | '3d' | 'bitstream' | 'hdl' | 'challenge';

const LAB_TABS: { id: LabTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'fabric', label: '8×8 Fabric Sandbox', Icon: Cpu },
  { id: '3d', label: 'Explorable 3D Die', Icon: Box },
  { id: 'bitstream', label: 'Bitstream Inspector', Icon: Binary },
  { id: 'hdl', label: 'Verilog IDE', Icon: Code2 },
  { id: 'challenge', label: 'Design Challenge', Icon: Award },
];

export const AdvancedLaboratory: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LabTab>('fabric');

  return (
    <section
      id="advanced-lab"
      className="scroll-mt-20 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-sky-400">Optional Sandbox · Level 3 Exploration</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              Advanced Laboratory
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              For readers who want hands-on experimentation beyond the guided tour: wire custom logic across an 8×8 grid, inspect the exploded 3D silicon die, compile your own Verilog subset, or tackle hardware design challenges.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Advanced laboratory tools"
            className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0B0F17] p-1.5 self-start"
          >
            {LAB_TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={activeTab === id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8">
        {activeTab === 'fabric' && <FabricWorkspace />}
        {activeTab === '3d' && <Fpga3DExplorer />}
        {activeTab === 'bitstream' && <BitstreamVisualizer />}
        {activeTab === 'hdl' && <HdlSynthesizer />}
        {activeTab === 'challenge' && <HardwareChallenge />}
      </div>
    </section>
  );
};
