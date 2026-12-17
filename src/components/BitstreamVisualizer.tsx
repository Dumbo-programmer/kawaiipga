import React, { useEffect, useMemo, useState } from 'react';
import { Binary, Cpu } from 'lucide-react';
import { useFpga } from '../context/FpgaContext';
import { serializeFabricToBitstream, type BitstreamCategory, type BitstreamField } from '../fpga/bitstream';

const CATEGORY_STYLES: Record<
  BitstreamCategory,
  { label: string; badge: string; border: string }
> = {
  HEADER: {
    label: 'Frame Header',
    badge: 'text-slate-300',
    border: 'border-slate-600/70 bg-slate-900/80',
  },
  IO_CONFIG: {
    label: 'I/O Config',
    badge: 'text-emerald-300',
    border: 'border-emerald-500/40 bg-emerald-950/30',
  },
  LUT_MEMORY: {
    label: 'LUT SRAM',
    badge: 'text-amber-300',
    border: 'border-amber-500/40 bg-amber-950/30',
  },
  FF_MODE: {
    label: 'Flip-Flop Mux',
    badge: 'text-indigo-300',
    border: 'border-indigo-500/40 bg-indigo-950/30',
  },
  ROUTING_MUX: {
    label: 'Routing Switch',
    badge: 'text-sky-300',
    border: 'border-sky-500/40 bg-sky-950/30',
  },
};

export const BitstreamVisualizer: React.FC = () => {
  const { fabric, setSelectedBlockId } = useFpga();
  const bitstream = useMemo(() => serializeFabricToBitstream(fabric), [fabric]);

  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [scanIndex, setScanIndex] = useState<number>(bitstream.fields.length);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    setScanIndex(bitstream.fields.length);
    if (bitstream.fields.length > 0 && !bitstream.fields.some((f) => f.id === selectedFieldId)) {
      setSelectedFieldId(bitstream.fields[1]?.id ?? bitstream.fields[0].id);
    }
  }, [bitstream.fields, selectedFieldId]);

  const selectedField: BitstreamField | undefined = useMemo(
    () => bitstream.fields.find((f) => f.id === selectedFieldId) ?? bitstream.fields[0],
    [bitstream.fields, selectedFieldId],
  );

  const handleGenerate = () => {
    setIsScanning(true);
    setScanIndex(0);
  };

  useEffect(() => {
    if (!isScanning) return;
    const timer = window.setInterval(() => {
      setScanIndex((prev) => {
        if (prev + 1 >= bitstream.fields.length) {
          setIsScanning(false);
          return bitstream.fields.length;
        }
        return prev + 1;
      });
    }, 110);
    return () => window.clearInterval(timer);
  }, [isScanning, bitstream.fields.length]);

  return (
    <section
      id="bitstream"
      className="scroll-mt-20 border-t border-slate-800/80 bg-[#070A11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-amber-400">05. Configuration Serialization</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              Inside the Configuration Bitstream
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Your active FPGA configuration serializes into a deterministic stream of configuration bits. Select any bit group to inspect the exact LUT, Flip-Flop, I/O pad, or routing switch it programs.
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-slate-500">
              Educational Bitstream Representation — simplified model derived from live simulator state, not a vendor-compatible bitstream format.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 self-start whitespace-nowrap shrink-0"
          >
            <Binary className="h-4 w-4" />
            <span>Generate Configuration</span>
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Total Configuration Bits', value: bitstream.totalBits },
            { label: 'Configured LUTs', value: bitstream.summary.configuredLuts },
            { label: 'Routing Selections', value: bitstream.summary.activeRoutes },
            { label: 'I/O Configurations', value: bitstream.summary.ioBlocks },
            { label: 'Flip-Flop Registers', value: bitstream.summary.flipFlops },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-slate-800 bg-[#0B0F17] px-4 py-3"
            >
              <div className="text-[11px] text-slate-400">{stat.label}</div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-100 tabular-nums">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Bitstream Grid + Field Inspector */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <span className="font-mono text-xs text-slate-300">
                Serialized Binary Frame ({bitstream.totalBits} bits)
              </span>
              <div className="flex flex-wrap gap-3 font-mono text-[11px]">
                {Object.entries(CATEGORY_STYLES).map(([cat, style]) => (
                  <span key={cat} className={style.badge}>
                    {style.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              <div className="flex flex-wrap gap-2">
                {bitstream.fields.map((field, index) => {
                  const style = CATEGORY_STYLES[field.category];
                  const isSelected = selectedField?.id === field.id;
                  const isLit = index < scanIndex;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      onClick={() => {
                        setSelectedFieldId(field.id);
                        if (field.resourceId.startsWith('CLB_') || field.resourceId.startsWith('IO_')) {
                          setSelectedBlockId(field.resourceId);
                        }
                      }}
                      className={`rounded-md border px-2.5 py-1.5 text-left font-mono text-xs transition-all ${
                        style.border
                      } ${isSelected ? 'ring-2 ring-amber-400' : ''} ${
                        isLit ? 'opacity-100' : 'opacity-25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span>{field.coordinate}</span>
                        <span>
                          [{field.startBit}:{field.endBit}]
                        </span>
                      </div>
                      <div className={`mt-0.5 tracking-wider ${style.badge}`}>{field.bits}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Raw contiguous binary dump */}
            <div className="mt-4 rounded-lg border border-slate-800 bg-[#06080D] p-3">
              <div className="mb-1 font-mono text-[10px] text-slate-500">
                Raw Serial Bit Sequence (MSB → LSB)
              </div>
              <div
                data-testid="bitstream-raw-sequence"
                className="max-h-20 overflow-y-auto break-all font-mono text-[11px] leading-relaxed text-slate-300"
              >
                {bitstream.bitString}
              </div>
            </div>
          </div>

          {/* Selected Bit Group Inspector */}
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-5 lg:col-span-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Cpu className="h-4 w-4 text-amber-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Bitfield Inspector
              </h3>
            </div>

            {selectedField ? (
              <div className="mt-4 space-y-3 font-mono text-xs">
                <div>
                  <div className="text-[11px] text-slate-400">Field Category</div>
                  <div className={`mt-0.5 font-semibold ${CATEGORY_STYLES[selectedField.category].badge}`}>
                    {CATEGORY_STYLES[selectedField.category].label}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Target Resource</div>
                  <div className="mt-0.5 text-slate-100">
                    {selectedField.resourceLabel} ({selectedField.coordinate})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Bit Offset Range</div>
                  <div className="mt-0.5 text-slate-200">
                    Bits {selectedField.startBit} – {selectedField.endBit} ({selectedField.bits.length} bits)
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Binary Payload</div>
                  <div className="mt-1 rounded border border-slate-800 bg-[#06080D] p-2.5 text-sm tracking-widest text-amber-300">
                    {selectedField.bits}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Hardware Meaning</div>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-slate-300">
                    {selectedField.description}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">Select a bit group to inspect.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
