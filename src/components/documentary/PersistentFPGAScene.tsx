import React from 'react';
import { useDocumentary } from '../../context/DocumentaryContext';

const GRID_ROWS = [0, 1, 2, 3];
const GRID_COLS = [0, 1, 2, 3];

export const PersistentFPGAScene: React.FC = () => {
  const { state, sceneModel } = useDocumentary();
  const ch = state.currentChapter;

  // Smoothly focus camera viewBox on the region currently taught while keeping the same chip model
  const viewBox =
    sceneModel.zoomPreset === 'clb'
      ? '155 110 340 275'
      : sceneModel.zoomPreset === 'routing'
        ? '145 125 360 270'
        : sceneModel.zoomPreset === 'core'
          ? '20 42 600 436'
          : '0 0 640 520';

  const isAnd = state.activeCircuit === 'AND';
  const showSignalInA = state.inputA === 1;
  const showSignalInB = state.inputB === 1;
  const showOut = state.simulationOutput === 1;

  // Logic blocks that highlight in Green (#347D62)
  const isBlockActive = (r: number, c: number) => {
    if (!sceneModel.packageOpen) return false;
    if (ch === 1) {
      return isAnd ? r === 1 && c === 1 : (r === 1 && c === 1) || (r === 2 && c === 2);
    }
    if (ch === 2) {
      return state.architectureFocus === 'all' || state.architectureFocus === 'logic';
    }
    if (ch === 3 || ch === 4 || ch === 5) {
      return r === 1 && c === 1;
    }
    if (ch === 6) {
      return (r === 1 && c === 1) || (r === 1 && c === 2 && state.activeRouting);
    }
    if (ch === 7) {
      if (state.configurationStage <= 2) return r === 1 && c === 1;
      return (r === 1 && c === 1) || (r === 1 && c === 2);
    }
    if (ch === 8) {
      return (r === 1 && c === 1) || (r === 1 && c === 2);
    }
    return (r === 1 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 1);
  };

  // Opacity dimming for Chapter 02 focus isolation
  const logicOpacity = ch === 2 && state.architectureFocus !== 'all' && state.architectureFocus !== 'logic' ? 0.32 : 1;
  const routingOpacity = ch === 2 && state.architectureFocus !== 'all' && state.architectureFocus !== 'routing' ? 0.25 : 1;
  const ioOpacity = ch === 2 && state.architectureFocus !== 'all' && state.architectureFocus !== 'io' ? 0.28 : 1;

  const figNum = state.hasStarted || ch > 1 ? String(ch).padStart(2, '0') : '00';

  return (
    <figure
      data-testid="persistent-fpga-scene"
      data-chapter={ch}
      data-circuit={state.activeCircuit}
      data-package-open={sceneModel.packageOpen ? 'true' : 'false'}
      className="overflow-hidden rounded border border-[#2A3A35] bg-[#17221F] text-[#F4F2EC]"
    >
      {/* Specimen Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[#2A3A35] px-5 py-3">
        <div className="font-mono text-[11px] tracking-wider text-[#C6CBC3] tabular-nums">
          FIG. {figNum} · PERSISTENT FPGA DIE
        </div>
        <div
          data-testid="scene-circuit-title"
          className="font-mono text-[11px] font-medium text-[#D79A42] truncate"
        >
          {sceneModel.circuitTitle}
        </div>
      </div>

      {/* Main Vector Hardware Canvas */}
      <div className="datasheet-grid-dark relative p-3 sm:p-5">
        <svg
          viewBox={viewBox}
          className="mx-auto block w-full max-w-[640px] select-none transition-all duration-500"
          role="img"
          aria-label={`Persistent FPGA architecture diagram: ${sceneModel.circuitTitle}`}
        >
          <defs>
            <marker id="arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#397BA5" />
            </marker>
            <marker id="arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#D79A42" />
            </marker>
          </defs>

          {/* Substrate Ceramic Package */}
          <rect
            x="48"
            y="36"
            width="544"
            height="448"
            rx="12"
            fill="#1D2A26"
            stroke="#3B4D47"
            strokeWidth="2"
          />

          {/* Pin-1 Gold/Amber Orientation Triangle */}
          <polygon points="64,474 78,474 64,460" fill="#D79A42" />
          <text x="84" y="474" className="fill-[#C6CBC3] font-mono text-[9px]">
            PIN 1
          </text>

          {/* Perimeter Metallic I/O Pins */}
          <g opacity={ioOpacity}>
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
              const xPos = 115 + idx * 65;
              const yPos = 95 + idx * 54;
              const isInA = idx === 2 && (ch >= 3 || ch === 1);
              const isInB = idx === 4 && (ch >= 3 || ch === 1);
              const isOutY = idx === 2 && (ch >= 3 || ch === 1);
              const isClk = idx === 2 && (ch === 5 || ch === 9);

              return (
                <g key={`pins-${idx}`}>
                  {/* Top Pins (CLK on pin 2) */}
                  <rect
                    x={xPos - 9}
                    y="20"
                    width="18"
                    height="18"
                    rx="2"
                    fill={isClk ? '#D79A42' : '#42524C'}
                    stroke={ch === 2 && state.architectureFocus === 'io' ? '#397BA5' : '#687872'}
                    strokeWidth="1.2"
                  />
                  {/* Bottom Pins */}
                  <rect
                    x={xPos - 9}
                    y="482"
                    width="18"
                    height="18"
                    rx="2"
                    fill="#42524C"
                    stroke={ch === 2 && state.architectureFocus === 'io' ? '#397BA5' : '#687872'}
                    strokeWidth="1.2"
                  />
                  {/* Left Input Pins */}
                  <rect
                    x="32"
                    y={yPos - 9}
                    width="18"
                    height="18"
                    rx="2"
                    fill={
                      isInA
                        ? showSignalInA
                          ? '#397BA5'
                          : '#2A404D'
                        : isInB
                          ? showSignalInB
                            ? '#397BA5'
                            : '#2A404D'
                          : '#42524C'
                    }
                    stroke={isInA || isInB || (ch === 2 && state.architectureFocus === 'io') ? '#397BA5' : '#687872'}
                    strokeWidth="1.4"
                  />
                  {/* Right Output Pins */}
                  <rect
                    x="590"
                    y={yPos - 9}
                    width="18"
                    height="18"
                    rx="2"
                    fill={isOutY ? (showOut ? '#347D62' : '#253D34') : '#42524C'}
                    stroke={isOutY || (ch === 2 && state.architectureFocus === 'io') ? '#347D62' : '#687872'}
                    strokeWidth="1.4"
                  />
                </g>
              );
            })}

            {/* Clear Pin Labels */}
            {sceneModel.packageOpen && (ch >= 3 || ch === 1) && (
              <g className="font-mono text-[10px] font-medium">
                <text x="56" y="194" className="fill-[#8AC4E8]">
                  IN A = {state.inputA}
                </text>
                <text x="56" y="302" className="fill-[#8AC4E8]">
                  IN B = {state.inputB}
                </text>
                <text
                  x="584"
                  y="194"
                  textAnchor="end"
                  className={showOut ? 'fill-[#7BD1AF]' : 'fill-[#C6CBC3]'}
                >
                  OUT Y = {state.simulationOutput}
                </text>
              </g>
            )}
            {sceneModel.packageOpen && (ch === 5 || ch === 9) && (
              <text x="246" y="54" textAnchor="middle" className="fill-[#D79A42] font-mono text-[10px]">
                CLK PULSE ({state.clockPulseCount})
              </text>
            )}
          </g>

          {/* Exposed Silicon Die Substrate */}
          <rect
            x="104"
            y="78"
            width="432"
            height="364"
            rx="6"
            fill="#111A18"
            stroke="#2F403B"
            strokeWidth="1.5"
          />

          {/* Configuration Bitstream Stream Banner (Ch 07 Steps 1-4) */}
          {sceneModel.showBitstreamFeed && (
            <g>
              <rect x="132" y="88" width="376" height="24" rx="3" fill="#2B2112" stroke="#D79A42" strokeWidth="1.4" />
              <text x="320" y="104" textAnchor="middle" className="fill-[#F3C884] font-mono text-[10px]">
                CONFIG STREAM → 1011 0110 0010 1100 (WRITING LUT &amp; SWITCHES)
              </text>
            </g>
          )}

          {/* Routing Tracks Grid (Horizontal & Vertical Metal Channels in open gaps between CLBs) */}
          <g opacity={routingOpacity}>
            {[182, 266, 350].map((y, r) => (
              <line
                key={`htrack-${r}`}
                x1="114"
                y1={y}
                x2="526"
                y2={y}
                stroke={ch === 2 && state.architectureFocus === 'routing' ? '#397BA5' : '#2E3F3A'}
                strokeWidth={ch === 2 && state.architectureFocus === 'routing' ? 2.4 : 1.6}
              />
            ))}
            {[210, 310, 410].map((x, c) => (
              <line
                key={`vtrack-${c}`}
                x1={x}
                y1="90"
                x2={x}
                y2="430"
                stroke={ch === 2 && state.architectureFocus === 'routing' ? '#397BA5' : '#2E3F3A'}
                strokeWidth={ch === 2 && state.architectureFocus === 'routing' ? 2.4 : 1.6}
              />
            ))}

            {/* Switch Matrix Crosspoints at every channel intersection */}
            {[182, 266, 350].map((cy, r) =>
              [210, 310, 410].map((cx, c) => {
                const isClosed =
                  (ch === 6 && state.activeRouting && r === 0 && c === 1) ||
                  (ch >= 7 && r === 0 && (c === 0 || c === 1));
                return (
                  <rect
                    key={`sw-${r}-${c}`}
                    x={cx - 6}
                    y={cy - 6}
                    width="12"
                    height="12"
                    rx="2"
                    fill={isClosed ? '#D79A42' : '#1E2B27'}
                    stroke={
                      isClosed
                        ? '#F3C884'
                        : ch === 2 && state.architectureFocus === 'routing'
                          ? '#397BA5'
                          : '#3B4D47'
                    }
                    strokeWidth="1.2"
                  />
                );
              }),
            )}
          </g>

          {/* Active Signal Routing Paths */}
          {sceneModel.packageOpen && (ch === 1 || ch === 3 || ch === 4 || ch >= 7) && (
            <g>
              {/* Input A to CLB [1,1] (x=222..298, y=196..252) */}
              <path
                d="M 50 203 L 210 203 L 210 214 L 220 214"
                fill="none"
                stroke={showSignalInA ? '#397BA5' : '#4C6470'}
                strokeWidth={showSignalInA ? 3.2 : 2}
                markerEnd="url(#arrow-blue)"
              />
              {/* Input B to CLB [1,1] */}
              <path
                d="M 50 311 L 210 311 L 210 236 L 220 236"
                fill="none"
                stroke={showSignalInB ? '#397BA5' : '#4C6470'}
                strokeWidth={showSignalInB ? 3.2 : 2}
                markerEnd="url(#arrow-blue)"
              />
              {/* CLB [1,1] Out to Output Y (or through CLB [1,2] for XOR / Reconfig) */}
              {state.activeCircuit === 'AND' && ch !== 8 && ch !== 9 ? (
                <path
                  d="M 298 224 L 310 224 L 310 182 L 502 182 L 502 203 L 588 203"
                  fill="none"
                  stroke={showOut ? '#347D62' : '#4A635A'}
                  strokeWidth={showOut ? 3.2 : 2}
                />
              ) : (
                <g>
                  <path
                    d="M 298 224 L 320 224"
                    fill="none"
                    stroke="#397BA5"
                    strokeWidth="3"
                  />
                  <path
                    d="M 398 224 L 410 224 L 410 203 L 588 203"
                    fill="none"
                    stroke={showOut ? '#347D62' : '#397BA5'}
                    strokeWidth="3"
                  />
                </g>
              )}

              {/* Subtle Moving Pulse Along Active Path */}
              {(showSignalInA || showSignalInB || showOut) && (
                <circle r="4" fill="#8AC4E8">
                  <animateMotion
                    dur="2.1s"
                    repeatCount="indefinite"
                    path={
                      state.activeCircuit === 'AND' && ch !== 8 && ch !== 9
                        ? 'M 50 203 L 210 203 L 298 224 L 310 182 L 502 182 L 588 203'
                        : 'M 50 203 L 210 203 L 398 224 L 410 203 L 588 203'
                    }
                  />
                </circle>
              )}
            </g>
          )}

          {/* Chapter 06: Explicit Before / After Routing Bridge between CLB A (298) and CLB B (322) */}
          {ch === 6 && (
            <g>
              {state.activeRouting ? (
                <>
                  <path
                    d="M 298 224 L 320 224"
                    fill="none"
                    stroke="#397BA5"
                    strokeWidth="3.5"
                    markerEnd="url(#arrow-blue)"
                  />
                  <circle cx="310" cy="224" r="5" fill="#D79A42" stroke="#F3C884" strokeWidth="1.2" />
                  <circle r="4.2" fill="#8AC4E8">
                    <animateMotion dur="1.4s" repeatCount="indefinite" path="M 294 224 L 326 224" />
                  </circle>
                  <rect x="266" y="168" width="88" height="18" rx="2" fill="#2B2112" stroke="#D79A42" />
                  <text x="310" y="180" textAnchor="middle" className="fill-[#F3C884] font-mono text-[8.5px] font-semibold">
                    SWITCH CLOSED
                  </text>
                </>
              ) : (
                <>
                  <line
                    x1="298"
                    y1="224"
                    x2="322"
                    y2="224"
                    stroke="#C6CBC3"
                    strokeDasharray="3 3"
                    strokeWidth="1.8"
                  />
                  <rect x="268" y="168" width="84" height="18" rx="2" fill="#17221F" stroke="#56635E" />
                  <text x="310" y="180" textAnchor="middle" className="fill-[#C6CBC3] font-mono text-[8.5px]">
                    OPEN (NO LINK)
                  </text>
                </>
              )}
            </g>
          )}

          {/* 4x4 Grid of Configurable Logic Blocks (CLBs) */}
          <g opacity={logicOpacity}>
            {GRID_ROWS.map((r) =>
              GRID_COLS.map((c) => {
                const bx = 184 + c * 102 - 66; // aligned cleanly between routing tracks
                const x = 180 + c * 102;
                const y = 114 + r * 84;
                const active = isBlockActive(r, c);
                const isHeroClb = r === 1 && c === 1;
                const isSecondClb = r === 1 && c === 2;
                const showHighlightAmber =
                  (ch === 7 && (state.configurationStage === 1 || state.configurationStage === 3) && isHeroClb) ||
                  (ch === 4 && isHeroClb);

                // Keep coordinates cleanly spaced inside die [118..518]
                const tileX = 122 + c * 100;
                const tileY = 112 + r * 84;
                void bx;
                void x;
                void y;

                return (
                  <g key={`clb-${r}-${c}`}>
                    <rect
                      x={tileX}
                      y={tileY}
                      width="76"
                      height="56"
                      rx="4"
                      fill={active ? '#1E3E33' : '#182420'}
                      stroke={showHighlightAmber ? '#D79A42' : active ? '#347D62' : '#32423D'}
                      strokeWidth={showHighlightAmber || active ? 2 : 1.2}
                    />
                    <text
                      x={tileX + 38}
                      y={tileY + 15}
                      textAnchor="middle"
                      className={`font-mono text-[8.5px] ${active ? 'fill-[#8CD6B9]' : 'fill-[#7B8781]'}`}
                    >
                      {isHeroClb && ch === 6 ? 'BLOCK A' : isSecondClb && ch === 6 ? 'BLOCK B' : `CLB ${r},${c}`}
                    </text>

                    {/* Inside Hero CLB [1,1]: LUT + Flip-Flop indicators */}
                    {isHeroClb && sceneModel.packageOpen ? (
                      <>
                        {/* LUT mini memory cells or state */}
                        <rect
                          x={tileX + 6}
                          y={tileY + 21}
                          width="36"
                          height="27"
                          rx="2.5"
                          fill={ch === 4 || (ch === 7 && state.configurationStage >= 1) ? '#2E2414' : '#12221D'}
                          stroke={ch === 4 || ch === 7 ? '#D79A42' : '#347D62'}
                          strokeWidth="1.2"
                        />
                        <text
                          x={tileX + 24}
                          y={tileY + 32}
                          textAnchor="middle"
                          className="fill-[#F3C884] font-mono text-[7px]"
                        >
                          LUT
                        </text>
                        <text
                          x={tileX + 24}
                          y={tileY + 43}
                          textAnchor="middle"
                          className="fill-[#F4F2EC] font-mono text-[8px] font-semibold"
                        >
                          {state.lutConfiguration.join('')}
                        </text>

                        {/* Flip-Flop sub-box */}
                        <rect
                          x={tileX + 46}
                          y={tileY + 21}
                          width="24"
                          height="27"
                          rx="2.5"
                          fill={ch === 5 ? '#1B3444' : '#12221D'}
                          stroke={ch === 5 ? '#397BA5' : '#4C615A'}
                          strokeWidth="1.2"
                        />
                        <text
                          x={tileX + 58}
                          y={tileY + 32}
                          textAnchor="middle"
                          className="fill-[#8AC4E8] font-mono text-[7px]"
                        >
                          FF
                        </text>
                        <text
                          x={tileX + 58}
                          y={tileY + 43}
                          textAnchor="middle"
                          className="fill-[#F4F2EC] font-mono text-[8px] font-semibold"
                        >
                          Q:{state.flipFlopQ}
                        </text>
                      </>
                    ) : (
                      <text
                        x={tileX + 38}
                        y={tileY + 38}
                        textAnchor="middle"
                        className={`font-mono text-[9px] ${active ? 'fill-[#F4F2EC]' : 'fill-[#56635E]'}`}
                      >
                        {active && isSecondClb && (state.activeCircuit === 'XOR' || ch === 6)
                          ? ch === 6
                            ? state.activeRouting
                              ? 'LINKED'
                              : 'IDLE'
                            : 'XOR STAGE'
                          : active
                            ? state.activeCircuit
                            : 'IDLE'}
                      </text>
                    )}
                  </g>
                );
              }),
            )}
          </g>

          {/* Chapter 04 Detailed LUT Address Selection Callout Overlay */}
          {sceneModel.showLutOverlay && ch === 4 && (
            <g>
              <rect x="172" y="136" width="302" height="196" rx="6" fill="#131C19" fillOpacity="0.94" stroke="#D79A42" strokeWidth="1.5" />
              <text x="188" y="156" className="fill-[#D79A42] font-mono text-[10px] font-semibold">
                INSIDE CLB [1,1] · 2-INPUT LOOKUP TABLE
              </text>

              {/* Step 1: Inputs */}
              <rect x="188" y="176" width="66" height="44" rx="3" fill="#1B303D" stroke="#397BA5" />
              <text x="221" y="194" textAnchor="middle" className="fill-[#8AC4E8] font-mono text-[9px]">
                1. INPUTS
              </text>
              <text x="221" y="210" textAnchor="middle" className="fill-[#F4F2EC] font-mono text-[11px] font-semibold">
                A={state.inputA} B={state.inputB}
              </text>

              {/* Step 2: Address */}
              <line x1="254" y1="198" x2="274" y2="198" stroke="#397BA5" strokeWidth="1.8" markerEnd="url(#arrow-blue)" />
              <rect x="278" y="176" width="68" height="44" rx="3" fill="#2A2216" stroke="#D79A42" />
              <text x="312" y="194" textAnchor="middle" className="fill-[#F3C884] font-mono text-[9px]">
                2. ADDRESS
              </text>
              <text x="312" y="210" textAnchor="middle" className="fill-[#F4F2EC] font-mono text-[11px] font-semibold">
                Slot {state.inputA}
                {state.inputB}
              </text>

              {/* Step 3: 4 Memory Cells */}
              <line x1="312" y1="220" x2="312" y2="238" stroke="#D79A42" strokeWidth="1.8" markerEnd="url(#arrow-amber)" />
              {(['00', '01', '10', '11'] as const).map((addr, idx) => {
                const selected = idx === sceneModel.activeAddressIndex;
                const cellX = 188 + idx * 68;
                return (
                  <g key={`lut-cell-${addr}`}>
                    <rect
                      x={cellX}
                      y="242"
                      width="60"
                      height="38"
                      rx="3"
                      fill={selected ? '#274E3E' : '#1C2623'}
                      stroke={selected ? '#347D62' : '#43524C'}
                      strokeWidth={selected ? 2 : 1}
                    />
                    <text x={cellX + 30} y="256" textAnchor="middle" className="fill-[#C6CBC3] font-mono text-[8px]">
                      ADDR {addr}
                    </text>
                    <text x={cellX + 30} y="272" textAnchor="middle" className="fill-[#F4F2EC] font-mono text-[12px] font-semibold">
                      {state.lutConfiguration[idx]}
                    </text>
                  </g>
                );
              })}

              {/* Step 4: Output */}
              <rect x="374" y="176" width="84" height="44" rx="3" fill={showOut ? '#1F4939' : '#1C2623'} stroke={showOut ? '#347D62' : '#586761'} />
              <text x="416" y="194" textAnchor="middle" className="fill-[#8CD6B9] font-mono text-[9px]">
                4. OUTPUT Y
              </text>
              <text x="416" y="210" textAnchor="middle" className="fill-[#F4F2EC] font-mono text-[12px] font-semibold">
                {state.simulationOutput}
              </text>
              <line x1="346" y1="261" x2="416" y2="224" stroke="#397BA5" strokeWidth="1.8" markerEnd="url(#arrow-blue)" />

              <text x="188" y="308" className="fill-[#C6CBC3] font-mono text-[9px]">
                3. SELECTED MEMORY BIT → DRIVES OUTPUT Y = {state.simulationOutput}
              </text>
            </g>
          )}

          {/* Chapter 05 D Flip-Flop Inspection Overlay */}
          {sceneModel.showFlipFlopOverlay && ch === 5 && (
            <g>
              <rect x="172" y="138" width="298" height="178" rx="6" fill="#131C19" fillOpacity="0.95" stroke="#397BA5" strokeWidth="1.5" />
              <text x="188" y="158" className="fill-[#8AC4E8] font-mono text-[10px] font-semibold">
                INSIDE CLB [1,1] · D FLIP-FLOP MEMORY
              </text>

              {/* D Input */}
              <line x1="188" y1="204" x2="256" y2="204" stroke={state.flipFlopD === 1 ? '#397BA5' : '#5B6C74'} strokeWidth="2.5" />
              <text x="190" y="196" className="fill-[#8AC4E8] font-mono text-[10px]">
                D (Input) = {state.flipFlopD}
              </text>

              {/* CLK Input */}
              <line x1="188" y1="268" x2="256" y2="268" stroke="#D79A42" strokeWidth="2.2" />
              <text x="190" y="260" className="fill-[#F3C884] font-mono text-[10px]">
                CLK (Pulses: {state.clockPulseCount})
              </text>

              {/* DFF Block */}
              <rect x="258" y="182" width="112" height="112" rx="4" fill="#1B2A25" stroke="#347D62" strokeWidth="2" />
              {/* Clock Edge Triangle */}
              <polygon points="258,261 271,268 258,275" fill="none" stroke="#D79A42" strokeWidth="1.6" />
              <text x="314" y="232" textAnchor="middle" className="fill-[#F4F2EC] font-editorial text-[16px]">
                D Flip-Flop
              </text>
              <text x="314" y="254" textAnchor="middle" className="fill-[#8CD6B9] font-mono text-[11px]">
                STORES: {state.flipFlopQ}
              </text>

              {/* Q Output */}
              <line x1="370" y1="236" x2="446" y2="236" stroke={state.flipFlopQ === 1 ? '#347D62' : '#54645E'} strokeWidth="2.8" />
              <text x="378" y="226" className="fill-[#8CD6B9] font-mono text-[10px] font-semibold">
                Q (Stored) = {state.flipFlopQ}
              </text>
            </g>
          )}

          {/* Chapter 02 Numbered Architectural Annotations */}
          {sceneModel.showArchitectureLabels && (
            <g className="font-mono text-[10px] font-semibold">
              <g opacity={logicOpacity}>
                <circle cx="132" cy="96" r="9.5" fill="#347D62" />
                <text x="132" y="100" textAnchor="middle" className="fill-[#F4F2EC]">1</text>
                <rect x="147" y="86" width="98" height="20" rx="2" fill="#17221F" stroke="#347D62" />
                <text x="196" y="100" textAnchor="middle" className="fill-[#F4F2EC]">LOGIC BLOCKS</text>
              </g>
              <g opacity={routingOpacity}>
                <circle cx="310" cy="266" r="9.5" fill="#397BA5" />
                <text x="310" y="270" textAnchor="middle" className="fill-[#F4F2EC]">2</text>
                <rect x="325" y="256" width="114" height="20" rx="2" fill="#17221F" stroke="#397BA5" />
                <text x="382" y="270" textAnchor="middle" className="fill-[#F4F2EC]">ROUTING TRACKS</text>
              </g>
              <g opacity={ioOpacity}>
                <circle cx="322" cy="54" r="9.5" fill="#D79A42" />
                <text x="322" y="58" textAnchor="middle" className="fill-[#202522]">3</text>
                <rect x="337" y="44" width="84" height="20" rx="2" fill="#17221F" stroke="#D79A42" />
                <text x="379" y="58" textAnchor="middle" className="fill-[#F4F2EC]">I/O PINS</text>
              </g>
            </g>
          )}

          {/* Protective Ceramic Package Lid (Closed in Hero, opens smoothly when exploration starts) */}
          <g
            style={{
              opacity: sceneModel.packageOpen ? 0 : 1,
              transform: sceneModel.packageOpen ? 'translate(22px, -26px)' : 'translate(0px, 0px)',
              transition: 'opacity 550ms ease, transform 550ms ease',
              pointerEvents: 'none',
            }}
          >
            <rect
              x="76"
              y="62"
              width="488"
              height="396"
              rx="10"
              fill="#222E2A"
              stroke="#485B54"
              strokeWidth="2"
            />
            <rect x="92" y="78" width="456" height="364" rx="6" fill="#1C2623" stroke="#33433D" />
            <circle cx="118" cy="414" r="9" fill="#D79A42" />
            <text x="320" y="238" textAnchor="middle" className="fill-[#F4F2EC] font-editorial text-[26px]">
              FPGA Silicon Package
            </text>
            <text x="320" y="268" textAnchor="middle" className="fill-[#C6CBC3] font-mono text-[12px] tracking-widest">
              FIELD-PROGRAMMABLE GATE ARRAY · 16 CLBs
            </text>
            <text x="320" y="294" textAnchor="middle" className="fill-[#D79A42] font-mono text-[11px]">
              SEALED DIE — PRESS START TO LOOK INSIDE
            </text>
          </g>
        </svg>
      </div>

      {/* Explanatory Figure Caption */}
      <figcaption className="border-t border-[#2A3A35] px-5 py-3.5">
        <p className="text-xs leading-relaxed text-[#E3E7E1]">
          {sceneModel.figureCaption}
        </p>

        {/* Consistent Color Semantics Key */}
        <div
          aria-label="Color semantics"
          className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#25332E] pt-2.5 font-mono text-[11px] text-[#C6CBC3]"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#347D62]" aria-hidden="true" />
            <span>Active Logic</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#397BA5]" aria-hidden="true" />
            <span>Signal Flow</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D79A42]" aria-hidden="true" />
            <span>Configuration</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#6B7670]" aria-hidden="true" />
            <span>Inactive Hardware</span>
          </span>
        </div>
      </figcaption>
    </figure>
  );
};
