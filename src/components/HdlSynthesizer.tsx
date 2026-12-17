import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Code2, Play } from 'lucide-react';
import { useFpga } from '../context/FpgaContext';
import {
  HDL_EXAMPLES,
  synthesizeVerilog,
  type SynthesisPipelineStage,
  type SynthesisReport,
} from '../fpga/hdl';

export const HdlSynthesizer: React.FC = () => {
  const { replaceFabric } = useFpga();

  const [code, setCode] = useState<string>(HDL_EXAMPLES[0].code);
  const [stages, setStages] = useState<SynthesisPipelineStage[]>(() => {
    const initial = synthesizeVerilog(HDL_EXAMPLES[0].code);
    return initial.ok ? initial.stages : [];
  });
  const [report, setReport] = useState<SynthesisReport | null>(() => {
    const initial = synthesizeVerilog(HDL_EXAMPLES[0].code);
    return initial.ok ? initial.report : null;
  });
  const [errorMsg, setErrorMsg] = useState<{ error: string; hint: string } | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(5);

  const handleSynthesize = () => {
    const res = synthesizeVerilog(code);
    if (!res.ok) {
      setErrorMsg({ error: res.error, hint: res.hint });
      return;
    }
    setErrorMsg(null);
    setStages(res.stages);
    setReport(res.report);
    setActiveStageIdx(0);
    replaceFabric(res.fabric);

    // Animate progression through the 6 synthesis stages
    let step = 0;
    const timer = window.setInterval(() => {
      step++;
      setActiveStageIdx(step);
      if (step >= res.stages.length - 1) {
        window.clearInterval(timer);
      }
    }, 180);
  };

  return (
    <section
      id="hdl-synthesis"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#06080D] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-amber-400">06. HDL to Hardware</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              Write Code. Watch Hardware Appear.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Edit the Verilog module below and run synthesis to parse the Boolean expression, map it into 2-input LUTs, place and route it onto the 8×8 fabric, and update the shared FPGA simulator.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {HDL_EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  setCode(ex.code);
                  setErrorMsg(null);
                }}
                className="rounded-md border border-slate-800 bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs text-slate-300 hover:border-amber-500/50 hover:text-white whitespace-nowrap shrink-0"
              >
                {ex.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Verilog Editor */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-[#0B0F17] p-4 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
                <Code2 className="h-4 w-4 text-sky-400" />
                <span>Verilog Subset Editor (1-bit wires: &amp;, |, ^, ~)</span>
              </div>
              <button
                type="button"
                onClick={handleSynthesize}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Run Synthesis</span>
              </button>
            </div>

            <label htmlFor="verilog-editor" className="sr-only">
              Verilog HDL Source Code
            </label>
            <textarea
              id="verilog-editor"
              data-testid="verilog-editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={12}
              className="mt-3 w-full flex-1 rounded-lg border border-slate-800 bg-[#06080D] p-4 font-mono text-xs leading-relaxed text-sky-100 focus:border-amber-500/60 focus:outline-none"
            />

            {errorMsg ? (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200"
              >
                <div className="flex items-center gap-2 font-semibold text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg.error}</span>
                </div>
                <p className="mt-1 text-red-200/80">{errorMsg.hint}</p>
              </div>
            ) : (
              <p className="mt-3 font-mono text-[11px] text-slate-500">
                Supported subset: scalar `input wire`, `output wire`, `assign y = expr;`, and `always @(posedge clk) q &lt;= expr;`.
              </p>
            )}
          </div>

          {/* Right: 6-Stage Synthesis Pipeline + Resource Report */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-5">
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Synthesis Pipeline
              </h3>
              <div className="mt-4 space-y-2.5">
                {stages.map((st, idx) => {
                  const done = idx <= activeStageIdx;
                  return (
                    <div
                      key={st.stage}
                      className={`rounded-lg border p-3 transition-colors ${
                        done
                          ? 'border-emerald-500/40 bg-[#06080D]'
                          : 'border-slate-800/70 bg-[#06080D]/40 opacity-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-slate-100">
                          {st.title}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-400">{st.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {report && (
              <div
                data-testid="synthesis-report"
                className="rounded-xl border border-slate-800 bg-[#0B0F17] p-5"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Synthesis Report · <span className="font-mono text-amber-400">{report.moduleName}</span>
                  </h3>
                  <a
                    href="#fabric-workspace"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-400 hover:text-sky-300"
                  >
                    <span>Inspect in Fabric</span>
                    <ArrowRight className="h-3 w-3" />
                  </a>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5 font-mono">
                  {[
                    { label: 'Logic Elements', val: report.logicElements },
                    { label: 'LUT Usage', val: report.lutCount },
                    { label: 'Flip-Flops', val: report.flipFlopCount },
                    { label: 'Routes', val: report.routingResources },
                    { label: 'I/O Count', val: report.ioCount },
                  ].map((item) => (
                    <div key={item.label} className="rounded border border-slate-800 bg-[#06080D] p-2.5">
                      <div className="text-[10px] text-slate-400">{item.label}</div>
                      <div className="mt-1 text-base font-semibold text-slate-100 tabular-nums">
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
