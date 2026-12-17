import React from 'react';
import type { PersistentSceneModel } from '../../fpga/documentaryState';
import type { ExperienceState } from '../../fpga/experienceController';

const GRID = [0, 1, 2, 3];

/**
 * Clean 2.5D Vector FPGA fallback used automatically whenever WebGL is unavailable,
 * preserving the exact same spatial chip identity and semantic color rules.
 */
export const PersistentFpgaSvgFallback: React.FC<{
  state: ExperienceState;
  sceneModel: PersistentSceneModel;
}> = ({ state, sceneModel }) => {
  const doc = state.docState;
  const ch = state.currentChapter;
  const showInA = doc.inputA === 1;
  const showInB = doc.inputB === 1;
  const showOut = doc.simulationOutput === 1;

  const isBlockActive = (r: number, c: number) => {
    if (!sceneModel.packageOpen) return false;
    if (ch === 2) return doc.architectureFocus === 'all' || doc.architectureFocus === 'logic';
    if (ch === 3 || ch === 4 || ch === 5) return r === 1 && c === 1;
    if (ch === 6) return (r === 1 && c === 1) || (r === 1 && c === 2 && doc.activeRouting);
    if (ch === 7) return doc.configurationStage <= 2 ? r === 1 && c === 1 : (r === 1 && c === 1) || (r === 1 && c === 2);
    return (r === 1 && c === 1) || (r === 1 && c === 2);
  };

  return (
    <svg
      viewBox="0 0 600 440"
      className="h-full w-full max-h-[420px] select-none"
      role="img"
      aria-label={`FPGA visual schematic: ${sceneModel.circuitTitle}`}
    >
      {/* Ceramic Substrate */}
      <rect x="64" y="34" width="472" height="372" rx="18" fill="#26334A" stroke="#475569" strokeWidth="3" />
      <polygon points="84,386 102,386 84,368" fill="#FFE5A3" />

      {/* I/O Pins */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const y = 84 + i * 54;
        const x = 114 + i * 74;
        const isA = i === 1;
        const isB = i === 3;
        const isY = i === 1;
        return (
          <g key={i}>
            <rect
              x="44"
              y={y - 9}
              width="20"
              height="18"
              rx="4"
              fill={isA ? (showInA ? '#4C9AD2' : '#94A3B8') : isB ? (showInB ? '#4C9AD2' : '#94A3B8') : '#CBD5E1'}
              stroke="#26334A"
              strokeWidth="1.5"
            />
            <rect
              x="536"
              y={y - 9}
              width="20"
              height="18"
              rx="4"
              fill={isY ? (showOut ? '#62B58B' : '#94A3B8') : '#CBD5E1'}
              stroke="#26334A"
              strokeWidth="1.5"
            />
            <rect x={x - 9} y="14" width="18" height="20" rx="4" fill={i === 2 && ch === 5 ? '#FFE5A3' : '#CBD5E1'} stroke="#26334A" strokeWidth="1.5" />
            <rect x={x - 9} y="406" width="18" height="20" rx="4" fill="#CBD5E1" stroke="#26334A" strokeWidth="1.5" />
          </g>
        );
      })}

      {/* Silicon Die */}
      <rect x="98" y="64" width="404" height="312" rx="12" fill="#323A5C" stroke="#DCD5F4" strokeWidth="2" />

      {/* Lavender Routing Tracks */}
      {[148, 220, 292].map((y, idx) => (
        <line key={`h-${idx}`} x1="108" y1={y} x2="492" y2={y} stroke="#DCD5F4" strokeOpacity="0.45" strokeWidth="3" />
      ))}
      {[196, 300, 404].map((x, idx) => (
        <line key={`v-${idx}`} x1={x} y1="74" x2={x} y2="366" stroke="#DCD5F4" strokeOpacity="0.45" strokeWidth="3" />
      ))}

      {/* Signal Paths when open */}
      {sceneModel.packageOpen && (
        <g fill="none" strokeLinecap="round">
          <path
            d="M 64 138 L 196 138 L 214 166"
            stroke={showInA ? '#4C9AD2' : '#64748B'}
            strokeWidth={showInA ? 4 : 2.5}
          />
          <path
            d="M 64 246 L 196 246 L 214 190"
            stroke={showInB ? '#4C9AD2' : '#64748B'}
            strokeWidth={showInB ? 4 : 2.5}
          />
          <path
            d={doc.activeCircuit === 'XOR' || (ch === 6 && doc.activeRouting) ? 'M 284 178 L 318 178 L 404 178 L 404 138 L 536 138' : 'M 284 178 L 300 178 L 300 148 L 536 138'}
            stroke={showOut ? '#62B58B' : '#94A3B8'}
            strokeWidth={showOut ? 4 : 2.5}
          />
        </g>
      )}

      {/* 4x4 CLB Grid */}
      {GRID.map((r) =>
        GRID.map((c) => {
          const x = 116 + c * 98;
          const y = 84 + r * 72;
          const active = isBlockActive(r, c);
          const isConfigHighlight = (ch === 4 || (ch === 7 && doc.configurationStage >= 1 && doc.configurationStage <= 4)) && r === 1 && c === 1;
          return (
            <g key={`clb-${r}-${c}`}>
              <rect
                x={x}
                y={y}
                width="74"
                height="50"
                rx="8"
                fill={active ? '#CDEBDD' : '#E2E6EC'}
                stroke={isConfigHighlight ? '#F2BA49' : active ? '#62B58B' : '#64748B'}
                strokeWidth={isConfigHighlight ? 3 : 2}
              />
              <text x={x + 37} y={y + 22} textAnchor="middle" className="fill-[#26334A] font-mono text-[10px] font-semibold">
                CLB {r},{c}
              </text>
              <text x={x + 37} y={y + 38} textAnchor="middle" className="fill-[#26334A] font-mono text-[9px]">
                {r === 1 && c === 1 ? `LUT ${doc.lutConfiguration.join('')}` : active ? 'Active' : 'Idle'}
              </text>
            </g>
          );
        }),
      )}

      {/* Ceramic Protective Lid (Closed in Ch 1) */}
      {!sceneModel.packageOpen && (
        <g>
          <rect x="86" y="54" width="428" height="332" rx="14" fill="#DCD5F4" stroke="#26334A" strokeWidth="3" />
          <circle cx="116" cy="356" r="10" fill="#FFE5A3" stroke="#26334A" strokeWidth="2" />
          <text x="300" y="210" textAnchor="middle" className="fill-[#26334A] font-display text-[24px] font-bold">
            FPGA Silicon Package
          </text>
          <text x="300" y="242" textAnchor="middle" className="fill-[#26334A]/80 font-mono text-[12px]">
            Press Let&apos;s Explore to open
          </text>
        </g>
      )}
    </svg>
  );
};
