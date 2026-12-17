import { describeLutChange, evalLut2, identifyLutFunction, LUT_PRESETS, stepDFlipFlop } from './logic';
import type { Bit } from './types';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type ActiveCircuitMode = 'AND' | 'XOR';
export type ReconfigStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface ChapterMeta {
  id: ChapterId;
  num: string;
  shortTitle: string;
  title: string;
}

export const CHAPTERS: ChapterMeta[] = [
  { id: 1, num: '01', shortTitle: 'MEET THE CHIP', title: 'Meet the Chip' },
  { id: 2, num: '02', shortTitle: 'OPEN THE CHIP', title: 'Open the Chip' },
  { id: 3, num: '03', shortTitle: 'DIGITAL LOGIC', title: 'Teaching the Chip to Think' },
  { id: 4, num: '04', shortTitle: 'THE LUT', title: 'The Lookup Table (LUT)' },
  { id: 5, num: '05', shortTitle: 'THE FLIP-FLOP', title: 'Remembering Values' },
  { id: 6, num: '06', shortTitle: 'PROGRAMMABLE ROUTING', title: 'How the Parts Connect' },
  { id: 7, num: '07', shortTitle: 'RECONFIGURATION', title: 'Same Chip, Different Circuit' },
  { id: 8, num: '08', shortTitle: 'VERILOG TO SILICON', title: 'Where Configuration Comes From' },
  { id: 9, num: '09', shortTitle: 'COMPLETE PICTURE', title: 'The Complete Picture' },
];

export interface DocumentaryState {
  hasStarted: boolean;
  currentChapter: ChapterId;
  activeCircuit: ActiveCircuitMode;
  architectureFocus: 'all' | 'logic' | 'routing' | 'io';
  lutConfiguration: [Bit, Bit, Bit, Bit];
  lutAnimStep: number; // 0..3 for Chapter 04 guided animation
  inputA: Bit;
  inputB: Bit;
  flipFlopD: Bit;
  flipFlopQ: Bit;
  clockState: Bit;
  clockPulseCount: number;
  waveformHistory: { cycle: number; d: Bit; clk: Bit; q: Bit }[];
  activeRouting: boolean;
  activeLogicBlocks: string[];
  configurationStage: ReconfigStage;
  hdlStage: number; // 0..6 for Chapter 08
  simulationOutput: Bit;
  completedInteractions: {
    ch1Continued: boolean;
    ch3BothOn: boolean;
    ch4LutEdited: boolean;
    ch5ClockPulsed: boolean;
    ch6BlocksConnected: boolean;
    ch7Reconfigured: boolean;
    ch7XorTested: boolean;
  };
}

export function computeEffectiveOutput(
  lutConfiguration: readonly [Bit, Bit, Bit, Bit],
  inputA: Bit,
  inputB: Bit,
): Bit {
  return evalLut2(lutConfiguration as [Bit, Bit, Bit, Bit], inputA, inputB);
}

export function createInitialDocumentaryState(): DocumentaryState {
  const initialLut: [Bit, Bit, Bit, Bit] = [...LUT_PRESETS.AND];
  return {
    hasStarted: false,
    currentChapter: 1,
    activeCircuit: 'AND',
    architectureFocus: 'all',
    lutConfiguration: initialLut,
    lutAnimStep: 3,
    inputA: 1,
    inputB: 0,
    flipFlopD: 1,
    flipFlopQ: 0,
    clockState: 0,
    clockPulseCount: 0,
    waveformHistory: [
      { cycle: 0, d: 0, clk: 0, q: 0 },
      { cycle: 1, d: 1, clk: 0, q: 0 },
    ],
    activeRouting: false,
    activeLogicBlocks: ['CLB_1_1'],
    configurationStage: 0,
    hdlStage: 0,
    simulationOutput: computeEffectiveOutput(initialLut, 1, 0),
    completedInteractions: {
      ch1Continued: false,
      ch3BothOn: false,
      ch4LutEdited: false,
      ch5ClockPulsed: false,
      ch6BlocksConnected: false,
      ch7Reconfigured: false,
      ch7XorTested: false,
    },
  };
}

export function setChapter(state: DocumentaryState, chapter: ChapterId): DocumentaryState {
  if (state.currentChapter === chapter) return state;

  // Keep sensible chapter defaults when scrolling naturally without forcing interactions
  let nextCircuit = state.activeCircuit;
  let nextLut: [Bit, Bit, Bit, Bit] = [...state.lutConfiguration];
  let nextActiveBlocks = state.activeLogicBlocks;

  if (chapter === 3 && !state.completedInteractions.ch4LutEdited && !state.completedInteractions.ch7Reconfigured) {
    nextCircuit = 'AND';
    nextLut = [...LUT_PRESETS.AND];
    nextActiveBlocks = ['CLB_1_1'];
  } else if (chapter === 6) {
    nextActiveBlocks = state.activeRouting ? ['CLB_1_1', 'CLB_1_2'] : ['CLB_1_1', 'CLB_1_2'];
  } else if (chapter === 7 && state.configurationStage === 0 && !state.completedInteractions.ch7Reconfigured) {
    nextCircuit = 'AND';
    nextLut = [...LUT_PRESETS.AND];
    nextActiveBlocks = ['CLB_1_1'];
  } else if (chapter >= 8 && !state.completedInteractions.ch7Reconfigured) {
    nextCircuit = 'XOR';
    nextLut = [...LUT_PRESETS.XOR];
    nextActiveBlocks = ['CLB_1_1', 'CLB_1_2'];
  }

  return {
    ...state,
    currentChapter: chapter,
    activeCircuit: nextCircuit,
    lutConfiguration: nextLut,
    activeLogicBlocks: nextActiveBlocks,
    simulationOutput: computeEffectiveOutput(nextLut, state.inputA, state.inputB),
  };
}

export function applySetInput(
  state: DocumentaryState,
  which: 'A' | 'B',
  value: Bit,
): DocumentaryState {
  const inputA = which === 'A' ? value : state.inputA;
  const inputB = which === 'B' ? value : state.inputB;
  const simulationOutput = computeEffectiveOutput(state.lutConfiguration, inputA, inputB);

  return {
    ...state,
    inputA,
    inputB,
    simulationOutput,
    completedInteractions: {
      ...state.completedInteractions,
      ch3BothOn: state.completedInteractions.ch3BothOn || (inputA === 1 && inputB === 1),
      ch7XorTested:
        state.completedInteractions.ch7XorTested ||
        (state.configurationStage >= 5 && state.activeCircuit === 'XOR'),
    },
  };
}

export function applyToggleLutBit(
  state: DocumentaryState,
  cellIndex: 0 | 1 | 2 | 3,
): { nextState: DocumentaryState; changeSummary: string; functionName: string } {
  const prevBits = [...state.lutConfiguration] as [Bit, Bit, Bit, Bit];
  const nextBits = [...state.lutConfiguration] as [Bit, Bit, Bit, Bit];
  nextBits[cellIndex] = nextBits[cellIndex] === 1 ? 0 : 1;

  const { summary, functionName } = describeLutChange(prevBits, nextBits);
  const nextCircuit: ActiveCircuitMode =
    nextBits.join('') === LUT_PRESETS.XOR.join('') ? 'XOR' : 'AND';

  const nextState: DocumentaryState = {
    ...state,
    activeCircuit: nextCircuit,
    lutConfiguration: nextBits,
    simulationOutput: computeEffectiveOutput(nextBits, state.inputA, state.inputB),
    completedInteractions: {
      ...state.completedInteractions,
      ch4LutEdited: true,
    },
  };

  return { nextState, changeSummary: summary, functionName };
}

export function applyResetLutToPreset(
  state: DocumentaryState,
  preset: 'AND' | 'XOR',
): DocumentaryState {
  const nextBits = [...LUT_PRESETS[preset]] as [Bit, Bit, Bit, Bit];
  return {
    ...state,
    activeCircuit: preset,
    lutConfiguration: nextBits,
    simulationOutput: computeEffectiveOutput(nextBits, state.inputA, state.inputB),
  };
}

export function applyToggleFlipFlopD(state: DocumentaryState, nextD?: Bit): DocumentaryState {
  const flipFlopD: Bit = nextD !== undefined ? nextD : state.flipFlopD === 1 ? 0 : 1;
  const nextCycle = state.waveformHistory.length;
  return {
    ...state,
    flipFlopD,
    waveformHistory: [
      ...state.waveformHistory.slice(-7),
      { cycle: nextCycle, d: flipFlopD, clk: 0, q: state.flipFlopQ },
    ],
  };
}

export function applyPulseClock(state: DocumentaryState): DocumentaryState {
  const result = stepDFlipFlop(state.flipFlopQ, {
    d: state.flipFlopD,
    clkPrev: 0,
    clkNext: 1,
    rst: 0,
  });
  const nextCycle = state.waveformHistory.length;

  return {
    ...state,
    flipFlopQ: result.q,
    clockState: 1,
    clockPulseCount: state.clockPulseCount + 1,
    waveformHistory: [
      ...state.waveformHistory.slice(-7),
      { cycle: nextCycle, d: state.flipFlopD, clk: 1, q: result.q },
    ],
    completedInteractions: {
      ...state.completedInteractions,
      ch5ClockPulsed: true,
    },
  };
}

export function applyConnectBlocks(state: DocumentaryState, connected = true): DocumentaryState {
  return {
    ...state,
    activeRouting: connected,
    activeLogicBlocks: connected ? ['CLB_1_1', 'CLB_1_2'] : ['CLB_1_1'],
    completedInteractions: {
      ...state.completedInteractions,
      ch6BlocksConnected: state.completedInteractions.ch6BlocksConnected || connected,
    },
  };
}

export function applyReconfigStep(state: DocumentaryState, stage: ReconfigStage): DocumentaryState {
  if (stage <= 2) {
    const andBits = [...LUT_PRESETS.AND] as [Bit, Bit, Bit, Bit];
    return {
      ...state,
      configurationStage: stage,
      activeCircuit: 'AND',
      lutConfiguration: andBits,
      activeRouting: true,
      activeLogicBlocks: ['CLB_1_1'],
      simulationOutput: computeEffectiveOutput(andBits, state.inputA, state.inputB),
    };
  }

  const xorBits = [...LUT_PRESETS.XOR] as [Bit, Bit, Bit, Bit];
  return {
    ...state,
    configurationStage: stage,
    activeCircuit: 'XOR',
    lutConfiguration: xorBits,
    activeRouting: true,
    activeLogicBlocks: ['CLB_1_1', 'CLB_1_2'],
    simulationOutput: computeEffectiveOutput(xorBits, state.inputA, state.inputB),
    completedInteractions: {
      ...state.completedInteractions,
      ch7Reconfigured: state.completedInteractions.ch7Reconfigured || stage >= 5,
    },
  };
}

export interface PersistentSceneModel {
  packageOpen: boolean;
  zoomPreset: 'full' | 'core' | 'clb' | 'routing';
  showArchitectureLabels: boolean;
  showLutOverlay: boolean;
  showFlipFlopOverlay: boolean;
  showRoutingBridge: boolean;
  showBitstreamFeed: boolean;
  showCompleteCircuit: boolean;
  activeAddressIndex: number;
  circuitTitle: string;
  figureCaption: string;
  lutFunctionName: string;
}

export function deriveSceneVisualModel(state: DocumentaryState): PersistentSceneModel {
  const ch = state.currentChapter;
  const activeAddressIndex = (state.inputA << 1) | state.inputB;
  const lutFunctionName = identifyLutFunction(state.lutConfiguration);

  if (!state.hasStarted && ch === 1) {
    return {
      packageOpen: false,
      zoomPreset: 'full',
      showArchitectureLabels: false,
      showLutOverlay: false,
      showFlipFlopOverlay: false,
      showRoutingBridge: false,
      showBitstreamFeed: false,
      showCompleteCircuit: false,
      activeAddressIndex,
      circuitTitle: 'Unconfigured Package',
      figureCaption: 'A sealed reprogrammable FPGA chip before looking inside its silicon die.',
      lutFunctionName,
    };
  }

  switch (ch) {
    case 1:
      return {
        packageOpen: false,
        zoomPreset: 'full',
        showArchitectureLabels: false,
        showLutOverlay: false,
        showFlipFlopOverlay: false,
        showRoutingBridge: false,
        showBitstreamFeed: false,
        showCompleteCircuit: false,
        activeAddressIndex,
        circuitTitle: 'Sealed FPGA Package',
        figureCaption:
          'A programmable FPGA chip before opening. Its internal silicon circuits can be rewired after manufacturing.',
        lutFunctionName,
      };
    case 2:
      return {
        packageOpen: true,
        zoomPreset: 'full',
        showArchitectureLabels: true,
        showLutOverlay: false,
        showFlipFlopOverlay: false,
        showRoutingBridge: false,
        showBitstreamFeed: false,
        showCompleteCircuit: false,
        activeAddressIndex,
        circuitTitle: 'Inside the Silicon Fabric',
        figureCaption:
          state.architectureFocus === 'logic'
            ? '1. Logic Blocks: a repeating grid of programmable digital computing tiles.'
            : state.architectureFocus === 'routing'
              ? '2. Routing Resources: metal tracks and electronic switches linking the grid.'
              : state.architectureFocus === 'io'
                ? '3. I/O Connections: perimeter pads carrying signals into and out of the chip.'
                : 'Inside the opened chip: logic blocks (green), routing grid (blue), and I/O pins.',
        lutFunctionName,
      };
    case 3:
      return {
        packageOpen: true,
        zoomPreset: 'core',
        showArchitectureLabels: false,
        showLutOverlay: false,
        showFlipFlopOverlay: false,
        showRoutingBridge: false,
        showBitstreamFeed: false,
        showCompleteCircuit: false,
        activeAddressIndex,
        circuitTitle: `AND Logic Test · A=${state.inputA} B=${state.inputB} → ${state.simulationOutput}`,
        figureCaption:
          state.inputA === 1 && state.inputB === 1
            ? 'Both switches are ON (1): signal flows through the active logic block to light Output Y = 1.'
            : 'Input switches drive the logic block. Output stays 0 unless both inputs are ON (1).',
        lutFunctionName,
      };
    case 4:
      return {
        packageOpen: true,
        zoomPreset: 'clb',
        showArchitectureLabels: false,
        showLutOverlay: true,
        showFlipFlopOverlay: false,
        showRoutingBridge: false,
        showBitstreamFeed: false,
        showCompleteCircuit: false,
        activeAddressIndex,
        circuitTitle: `Lookup Table · ${lutFunctionName}`,
        figureCaption: `Inputs A=${state.inputA}, B=${state.inputB} select address ${state.inputA}${state.inputB}, reading stored bit ${state.lutConfiguration[activeAddressIndex]} out to Y.`,
        lutFunctionName,
      };
    case 5:
      return {
        packageOpen: true,
        zoomPreset: 'clb',
        showArchitectureLabels: false,
        showLutOverlay: false,
        showFlipFlopOverlay: true,
        showRoutingBridge: false,
        showBitstreamFeed: false,
        showCompleteCircuit: false,
        activeAddressIndex,
        circuitTitle: `D Flip-Flop · D=${state.flipFlopD} · Q=${state.flipFlopQ}`,
        figureCaption: `Data D=${state.flipFlopD} waits at the input until a rising clock pulse captures it into stored output Q=${state.flipFlopQ}.`,
        lutFunctionName,
      };
    case 6:
      return {
        packageOpen: true,
        zoomPreset: 'routing',
        showArchitectureLabels: false,
        showLutOverlay: false,
        showFlipFlopOverlay: false,
        showRoutingBridge: true,
        showBitstreamFeed: false,
        showCompleteCircuit: false,
        activeAddressIndex,
        circuitTitle: state.activeRouting ? 'Blocks Connected via Switch Matrix' : 'Isolated Logic Blocks',
        figureCaption: state.activeRouting
          ? 'Electronic switches in the matrix closed, sending signals from Block A to Block B across fixed tracks.'
          : 'Logic Block A and Logic Block B sit side by side, disconnected until routing switches close.',
        lutFunctionName,
      };
    case 7:
      return {
        packageOpen: true,
        zoomPreset: 'core',
        showArchitectureLabels: false,
        showLutOverlay: true,
        showFlipFlopOverlay: false,
        showRoutingBridge: true,
        showBitstreamFeed: state.configurationStage >= 1 && state.configurationStage <= 4,
        showCompleteCircuit: state.configurationStage >= 5,
        activeAddressIndex,
        circuitTitle:
          state.configurationStage === 0
            ? 'Before · AND Circuit [0001]'
            : state.configurationStage <= 4
              ? `Reconfiguring · Step ${state.configurationStage} of 6`
              : `After · XOR Circuit [0110] · Y=${state.simulationOutput}`,
        figureCaption:
          state.configurationStage === 0
            ? 'Currently configured as AND [0001]. Press Reconfigure to load new configuration bits.'
            : state.configurationStage === 1
              ? 'Step 1: Identifying the current AND LUT memory cells [0, 0, 0, 1].'
              : state.configurationStage === 2
                ? 'Step 2: Binary configuration stream enters the chip configuration registers.'
                : state.configurationStage === 3
                  ? 'Step 3: LUT memory cells rewrite from [0, 0, 0, 1] to XOR [0, 1, 1, 0].'
                  : state.configurationStage === 4
                    ? 'Step 4: Old AND paths fade while new XOR switch-matrix routes illuminate.'
                    : `Step 5 & 6: Reconfiguration complete. The exact same silicon now computes ${state.inputA} XOR ${state.inputB} = ${state.simulationOutput}.`,
        lutFunctionName,
      };
    case 8:
      return {
        packageOpen: true,
        zoomPreset: 'full',
        showArchitectureLabels: false,
        showLutOverlay: true,
        showFlipFlopOverlay: false,
        showRoutingBridge: true,
        showBitstreamFeed: state.hdlStage >= 5,
        showCompleteCircuit: state.hdlStage >= 6,
        activeAddressIndex,
        circuitTitle: `Toolchain Stage ${state.hdlStage + 1} of 7`,
        figureCaption:
          'Compiler tools automatically translate `assign y = a ^ b;` into these exact LUT bits and routing switches.',
        lutFunctionName,
      };
    case 9:
    default:
      return {
        packageOpen: true,
        zoomPreset: 'full',
        showArchitectureLabels: true,
        showLutOverlay: true,
        showFlipFlopOverlay: true,
        showRoutingBridge: true,
        showBitstreamFeed: false,
        showCompleteCircuit: true,
        activeAddressIndex,
        circuitTitle: 'Complete Reconfigurable Architecture',
        figureCaption:
          'Zoomed out to the full chip: I/O pads, LUTs, Flip-Flops, and routing switches working together as one circuit.',
        lutFunctionName,
      };
  }
}
