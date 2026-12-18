import {
  applyConnectBlocks,
  applyPulseClock,
  applyReconfigStep,
  applyResetLutToPreset,
  applySetInput,
  applyToggleFlipFlopD,
  applyToggleLutBit,
  CHAPTERS,
  createInitialDocumentaryState,
  deriveSceneVisualModel,
  setChapter,
  type ChapterId,
  type DocumentaryState,
  type PersistentSceneModel,
  type ReconfigStage,
} from './documentaryState';
import type { Bit } from './types';

export type SfxEvent =
  | 'enter_lab'
  | 'open_fpga'
  | 'select_component'
  | 'signal_travel'
  | 'logic_gate'
  | 'lut_config'
  | 'clock_pulse'
  | 'routing_connect'
  | 'reconfigure'
  | 'experiment_success'
  | 'chapter_transition';

export type AssistantMood =
  | 'welcoming'
  | 'lookingAtChip'
  | 'pointing'
  | 'thoughtful'
  | 'excited';

export type CameraPreset =
  | 'hero_wide'
  | 'hero_approach'
  | 'die_overview'
  | 'focus_logic'
  | 'focus_routing'
  | 'focus_io'
  | 'gate_core'
  | 'lut_zoom'
  | 'ff_zoom'
  | 'routing_bridge'
  | 'reconfig_stage'
  | 'hdl_overview'
  | 'finale_zoom_out';

export type InteractionCheckpoint =
  | 'ch3_and'
  | 'ch4_lut'
  | 'ch5_ff'
  | 'ch6_route'
  | 'ch7_reconfig'
  | 'ch9_finale';

export interface SceneBeat {
  id: string;
  chapterId: ChapterId;
  durationMs: number;
  speakerMood: AssistantMood;
  headline: string;
  speech: string;
  cameraPreset: CameraPreset;
  waitForInteraction?: InteractionCheckpoint;
  completionSpeech?: string;
  celebrationMs?: number;
  architectureFocus?: 'all' | 'logic' | 'routing' | 'io';
  lutAnimStep?: number;
  hdlStage?: number;
  reconfigStage?: ReconfigStage;
  sfxOnEnter?: SfxEvent;
}

export interface ChapterSceneGroup {
  chapterId: ChapterId;
  num: string;
  shortTitle: string;
  title: string;
  summary: string;
  beats: SceneBeat[];
}

export const CHAPTER_SCENES: ChapterSceneGroup[] = [
  {
    chapterId: 1,
    num: '01',
    shortTitle: 'WELCOME TO THE LAB',
    title: 'Meet the Chip',
    summary: 'Discover why an FPGA can reshape its physical hardware after leaving the factory.',
    beats: [
      {
        id: '1-welcome',
        chapterId: 1,
        durationMs: 4200,
        speakerMood: 'welcoming',
        headline: 'A Reprogrammable Computer Chip',
        speech:
          'Here is an FPGA on the workbench. Unlike a standard chip, it does not stay locked to a single fixed circuit.',
        cameraPreset: 'hero_wide',
      },
      {
        id: '1-question',
        chapterId: 1,
        durationMs: 5200,
        speakerMood: 'lookingAtChip',
        headline: 'Changing Circuits Without Changing Silicon',
        speech:
          'What if a computer chip could change its physical circuit after leaving the factory? Let us move closer and lift the lid.',
        cameraPreset: 'hero_approach',
        sfxOnEnter: 'select_component',
      },
    ],
  },
  {
    chapterId: 2,
    num: '02',
    shortTitle: 'INSIDE THE FPGA',
    title: 'Inside the FPGA',
    summary: 'Open the chip casing to reveal logic blocks, LUTs, flip-flops, routing tracks, and I/O pins.',
    beats: [
      {
        id: '2-open',
        chapterId: 2,
        durationMs: 4200,
        speakerMood: 'excited',
        headline: 'Opening the Silicon Package',
        speech:
          'With the protective lid removed, you can see the silicon die inside: a repeating grid of programmable blocks waiting to be wired.',
        cameraPreset: 'die_overview',
        architectureFocus: 'all',
        sfxOnEnter: 'open_fpga',
      },
      {
        id: '2-clb',
        chapterId: 2,
        durationMs: 4600,
        speakerMood: 'pointing',
        headline: 'Configurable Logic Blocks (LUTs + Flip-Flops)',
        speech:
          'These green tiles are Configurable Logic Blocks. Each holds a Look-Up Table to compute outputs and a Flip-Flop to hold state.',
        cameraPreset: 'focus_logic',
        architectureFocus: 'logic',
        sfxOnEnter: 'select_component',
      },
      {
        id: '2-routing',
        chapterId: 2,
        durationMs: 4200,
        speakerMood: 'pointing',
        headline: 'Programmable Routing & I/O Pins',
        speech:
          'Lavender tracks with golden switches link the blocks together, while outer I/O pins carry signals onto and off the chip.',
        cameraPreset: 'focus_routing',
        architectureFocus: 'routing',
        sfxOnEnter: 'signal_travel',
      },
      {
        id: '2-io',
        chapterId: 2,
        durationMs: 3600,
        speakerMood: 'thoughtful',
        headline: 'Perimeter Input & Output Blocks',
        speech:
          'Signals arrive from buttons or sensors at the blue input pins on the left and exit through the green output pins on the right.',
        cameraPreset: 'focus_io',
        architectureFocus: 'io',
        sfxOnEnter: 'select_component',
      },
    ],
  },
  {
    chapterId: 3,
    num: '03',
    shortTitle: 'LOGIC GATES',
    title: 'Logic Gates',
    summary: 'Send 0 and 1 electrical signals into an AND gate and test both inputs.',
    beats: [
      {
        id: '3-intro',
        chapterId: 3,
        durationMs: 4600,
        speakerMood: 'thoughtful',
        headline: 'Signals Are 0 (OFF) and 1 (ON)',
        speech:
          'Inside digital hardware, 0 means OFF and 1 means ON. This block is configured as an AND gate: Output Y is 1 only when both inputs are 1.',
        cameraPreset: 'gate_core',
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '3-try',
        chapterId: 3,
        durationMs: 12000,
        speakerMood: 'pointing',
        headline: 'Test the AND Gate Yourself',
        speech:
          'Toggle Input A and Input B below until both are ON, then watch Output Y turn green.',
        completionSpeech:
          'Both A and B are 1, so the signal passes through and drives Output Y to 1.',
        celebrationMs: 2800,
        cameraPreset: 'gate_core',
        waitForInteraction: 'ch3_and',
      },
    ],
  },
  {
    chapterId: 4,
    num: '04',
    shortTitle: 'THE LUT',
    title: 'The Look-Up Table (LUT)',
    summary: 'Zoom into a LUT memory table and flip one stored configuration bit.',
    beats: [
      {
        id: '4-explain',
        chapterId: 4,
        durationMs: 4800,
        speakerMood: 'thoughtful',
        headline: 'Logic Built from a Small Memory Table',
        speech:
          'Instead of hardwired gates, a Look-Up Table stores 4 configuration bits. Inputs A and B pick an address slot and read out its stored value.',
        cameraPreset: 'lut_zoom',
        lutAnimStep: 2,
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '4-edit',
        chapterId: 4,
        durationMs: 12000,
        speakerMood: 'pointing',
        headline: 'Flip a Configuration Bit',
        speech:
          'Click any yellow LUT memory slot below, such as Slot 11, to change what this hardware block computes.',
        completionSpeech:
          'Flipping one stored bit changed the logic function immediately without changing any physical wires.',
        celebrationMs: 3000,
        cameraPreset: 'lut_zoom',
        lutAnimStep: 3,
        waitForInteraction: 'ch4_lut',
      },
    ],
  },
  {
    chapterId: 5,
    num: '05',
    shortTitle: 'FLIP-FLOPS',
    title: 'Flip-Flops & Clock Memory',
    summary: 'Compare instant combinational logic with clocked state stored in a D Flip-Flop.',
    beats: [
      {
        id: '5-explain',
        chapterId: 5,
        durationMs: 4800,
        speakerMood: 'thoughtful',
        headline: 'Remembering Values Across Clock Cycles',
        speech:
          'LUT outputs react immediately to their inputs. To remember a value between steps, a Flip-Flop samples Input D whenever the clock rises.',
        cameraPreset: 'ff_zoom',
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '5-pulse',
        chapterId: 5,
        durationMs: 12000,
        speakerMood: 'pointing',
        headline: 'Send a Rising Clock Pulse',
        speech:
          'Set Input D and press Send Clock Pulse. Until the clock edge rises, stored output Q keeps holding its previous bit.',
        completionSpeech:
          'On the rising clock edge, the flip-flop sampled Input D and saved it at Output Q.',
        celebrationMs: 2800,
        cameraPreset: 'ff_zoom',
        waitForInteraction: 'ch5_ff',
      },
    ],
  },
  {
    chapterId: 6,
    num: '06',
    shortTitle: 'ROUTING',
    title: 'Programmable Routing',
    summary: 'Close programmable switch-matrix bridges so signals travel between logic blocks.',
    beats: [
      {
        id: '6-explain',
        chapterId: 6,
        durationMs: 4400,
        speakerMood: 'lookingAtChip',
        headline: 'How Logic Blocks Connect',
        speech:
          'Block A and Block B sit side by side with no active link between them. Programmable routing switches decide which tracks connect.',
        cameraPreset: 'routing_bridge',
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '6-connect',
        chapterId: 6,
        durationMs: 12000,
        speakerMood: 'pointing',
        headline: 'Close the Switch Matrix',
        speech:
          'Press Connect Logic Blocks to close the yellow routing switch and send a signal across to Block B.',
        completionSpeech:
          'The switch closed, creating a live signal path from Block A into Block B.',
        celebrationMs: 2800,
        cameraPreset: 'routing_bridge',
        waitForInteraction: 'ch6_route',
      },
    ],
  },
  {
    chapterId: 7,
    num: '07',
    shortTitle: 'RECONFIGURATION',
    title: 'Rewiring AND into XOR Live',
    summary: 'Watch the FPGA replace AND logic and routing with XOR hardware on the exact same silicon.',
    beats: [
      {
        id: '7-setup',
        chapterId: 7,
        durationMs: 4400,
        speakerMood: 'thoughtful',
        headline: 'Rewiring Hardware Configuration',
        speech:
          'Right now the FPGA implements an AND gate [0, 0, 0, 1]. Nothing physical needs to be swapped, because we can load a different configuration.',
        cameraPreset: 'reconfig_stage',
        reconfigStage: 0,
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '7-trigger',
        chapterId: 7,
        durationMs: 14000,
        speakerMood: 'excited',
        headline: 'Rewrite Memory and Routing Live',
        speech:
          'Press Reconfigure to XOR to load [0, 1, 1, 0] into the LUT and enable the new routing path.',
        completionSpeech:
          'Done. The same silicon chip now acts as an XOR circuit, outputting 1 only when A and B differ.',
        celebrationMs: 4200,
        cameraPreset: 'reconfig_stage',
        waitForInteraction: 'ch7_reconfig',
      },
    ],
  },
  {
    chapterId: 8,
    num: '08',
    shortTitle: 'HDL TO HARDWARE',
    title: 'From HDL Code to Hardware',
    summary: 'Follow how Verilog code compiles into a binary bitstream that configures the chip.',
    beats: [
      {
        id: '8-hdl',
        chapterId: 8,
        durationMs: 4200,
        speakerMood: 'thoughtful',
        headline: 'Writing Hardware Behavior in Verilog',
        speech:
          'Engineers describe circuits in a Hardware Description Language like Verilog (`assign y = a ^ b;`). The FPGA never runs Verilog directly.',
        cameraPreset: 'hdl_overview',
        hdlStage: 0,
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '8-synth',
        chapterId: 8,
        durationMs: 4200,
        speakerMood: 'pointing',
        headline: 'Synthesis and Logic Mapping',
        speech:
          'Compiler tools turn that description into logic gates, map them into LUT truth tables, and place them onto blocks across the die.',
        cameraPreset: 'hdl_overview',
        hdlStage: 3,
        sfxOnEnter: 'lut_config',
      },
      {
        id: '8-bitstream',
        chapterId: 8,
        durationMs: 4400,
        speakerMood: 'excited',
        headline: 'Generating the Binary Bitstream',
        speech:
          'Finally, every LUT bit and routing switch setting is packed into a binary bitstream file that programs the chip.',
        cameraPreset: 'hdl_overview',
        hdlStage: 6,
        sfxOnEnter: 'signal_travel',
      },
    ],
  },
  {
    chapterId: 9,
    num: '09',
    shortTitle: 'FINAL REVEAL',
    title: 'The Final Reveal',
    summary: 'Zoom out to view the fully configured FPGA hardware.',
    beats: [
      {
        id: '9-zoomout',
        chapterId: 9,
        durationMs: 3600,
        speakerMood: 'lookingAtChip',
        headline: 'The Complete Reconfigurable Chip',
        speech:
          'Zooming back out shows the whole chip working together: I/O pins, LUTs, Flip-Flops, and programmable routing switches.',
        cameraPreset: 'finale_zoom_out',
        sfxOnEnter: 'chapter_transition',
      },
      {
        id: '9-finale',
        chapterId: 9,
        durationMs: 12000,
        speakerMood: 'excited',
        headline: 'Same Silicon, Different Hardware',
        speech:
          'The physical silicon stayed identical. Only the stored configuration bits changed.',
        cameraPreset: 'finale_zoom_out',
        waitForInteraction: 'ch9_finale',
        sfxOnEnter: 'experiment_success',
      },
    ],
  },
];

export interface ExperienceState {
  hasEnteredLab: boolean;
  docState: DocumentaryState;
  currentChapter: ChapterId;
  beatIndex: number;
  beatElapsedMs: number;
  isPlaying: boolean;
  isPausedByUser: boolean;
  isPausedByManualScroll: boolean;
  waitingForInteraction: InteractionCheckpoint | null;
  celebrationRemainingMs: number;
  reducedMotion: boolean;
  cameraPreset: CameraPreset;
  lastSfxQueue: SfxEvent[];
}

export function getActiveBeat(state: ExperienceState): SceneBeat {
  const group = CHAPTER_SCENES.find((c) => c.chapterId === state.currentChapter) ?? CHAPTER_SCENES[0];
  return group.beats[Math.min(state.beatIndex, group.beats.length - 1)];
}

export function applyBeatSideEffects(
  doc: DocumentaryState,
  beat: SceneBeat,
): DocumentaryState {
  let next = setChapter(doc, beat.chapterId);
  next = { ...next, hasStarted: true };

  if (beat.architectureFocus) {
    next = { ...next, architectureFocus: beat.architectureFocus };
  }
  if (typeof beat.lutAnimStep === 'number') {
    next = { ...next, lutAnimStep: beat.lutAnimStep };
  }
  if (typeof beat.hdlStage === 'number') {
    next = { ...next, hdlStage: beat.hdlStage };
  }
  if (typeof beat.reconfigStage === 'number') {
    next = applyReconfigStep(next, beat.reconfigStage);
  }
  return next;
}

export function createInitialExperienceState(reducedMotion = false): ExperienceState {
  const baseDoc = createInitialDocumentaryState();
  const firstBeat = CHAPTER_SCENES[0].beats[0];
  return {
    hasEnteredLab: false,
    docState: baseDoc,
    currentChapter: 1,
    beatIndex: 0,
    beatElapsedMs: 0,
    isPlaying: false,
    isPausedByUser: false,
    isPausedByManualScroll: false,
    waitingForInteraction: null,
    celebrationRemainingMs: 0,
    reducedMotion,
    cameraPreset: firstBeat.cameraPreset,
    lastSfxQueue: [],
  };
}

export function startLabExperience(state: ExperienceState): ExperienceState {
  const firstBeat = CHAPTER_SCENES[0].beats[0];
  const docState = applyBeatSideEffects(createInitialDocumentaryState(), firstBeat);
  return {
    ...state,
    hasEnteredLab: true,
    docState,
    currentChapter: 1,
    beatIndex: 0,
    beatElapsedMs: 0,
    isPlaying: true,
    isPausedByUser: false,
    isPausedByManualScroll: false,
    waitingForInteraction: null,
    celebrationRemainingMs: 0,
    cameraPreset: firstBeat.cameraPreset,
    lastSfxQueue: ['enter_lab'],
  };
}

function transitionToLocation(
  state: ExperienceState,
  chapterId: ChapterId,
  beatIndex: number,
): ExperienceState {
  const group = CHAPTER_SCENES.find((c) => c.chapterId === chapterId) ?? CHAPTER_SCENES[0];
  const clampedIdx = Math.max(0, Math.min(group.beats.length - 1, beatIndex));
  const beat = group.beats[clampedIdx];
  const nextDoc = applyBeatSideEffects(state.docState, beat);
  const sfxQueue: SfxEvent[] = beat.sfxOnEnter ? [beat.sfxOnEnter] : [];

  return {
    ...state,
    hasEnteredLab: true,
    docState: nextDoc,
    currentChapter: chapterId,
    beatIndex: clampedIdx,
    beatElapsedMs: 0,
    waitingForInteraction: beat.waitForInteraction ?? null,
    celebrationRemainingMs: 0,
    cameraPreset: beat.cameraPreset,
    lastSfxQueue: sfxQueue,
  };
}

export function advanceExperienceTick(
  state: ExperienceState,
  deltaMs: number,
): ExperienceState {
  if (!state.hasEnteredLab || !state.isPlaying || state.isPausedByUser || state.isPausedByManualScroll) {
    return state;
  }

  const dt = Math.max(0, Math.min(250, deltaMs));
  const activeBeat = getActiveBeat(state);

  // If celebrating a completed interaction, count down before advancing to next beat/chapter
  if (state.celebrationRemainingMs > 0) {
    const remaining = state.celebrationRemainingMs - dt;
    if (remaining > 0) {
      return { ...state, celebrationRemainingMs: remaining, lastSfxQueue: [] };
    }
    return advanceToNextBeatOrChapter({ ...state, celebrationRemainingMs: 0 });
  }

  // Pause automatically when waiting for an interactive checkpoint
  if (state.waitingForInteraction) {
    return state.lastSfxQueue.length ? { ...state, lastSfxQueue: [] } : state;
  }

  const nextElapsed = state.beatElapsedMs + dt;
  if (nextElapsed < activeBeat.durationMs) {
    return { ...state, beatElapsedMs: nextElapsed, lastSfxQueue: [] };
  }

  return advanceToNextBeatOrChapter(state);
}

export function advanceToNextBeatOrChapter(state: ExperienceState): ExperienceState {
  const group = CHAPTER_SCENES.find((c) => c.chapterId === state.currentChapter) ?? CHAPTER_SCENES[0];
  if (state.beatIndex + 1 < group.beats.length) {
    return transitionToLocation(state, state.currentChapter, state.beatIndex + 1);
  }
  if (state.currentChapter < 9) {
    const nextCh = (state.currentChapter + 1) as ChapterId;
    return transitionToLocation(state, nextCh, 0);
  }
  // End of Chapter 9 finale stays cleanly open
  return {
    ...state,
    isPlaying: false,
    waitingForInteraction: 'ch9_finale',
    lastSfxQueue: [],
  };
}

export function jumpToBeatScene(
  state: ExperienceState,
  chapterId: ChapterId,
  beatIndex: number,
  resumePlayback = false,
): ExperienceState {
  const next = transitionToLocation(state, chapterId, beatIndex);
  return {
    ...next,
    isPlaying: resumePlayback,
    // Landing from search/deep links pauses on the scene so it can be read.
    isPausedByUser: !resumePlayback,
    isPausedByManualScroll: false,
  };
}

export function jumpToChapterScene(
  state: ExperienceState,
  chapterId: ChapterId,
  resumePlayback = true,
): ExperienceState {
  return jumpToBeatScene(state, chapterId, 0, resumePlayback);
}

export function replayCurrentScene(state: ExperienceState): ExperienceState {
  const next = transitionToLocation(state, state.currentChapter, 0);
  return {
    ...next,
    isPlaying: true,
    isPausedByUser: false,
    isPausedByManualScroll: false,
  };
}

export function pauseByUser(state: ExperienceState): ExperienceState {
  return {
    ...state,
    isPlaying: false,
    isPausedByUser: true,
    lastSfxQueue: [],
  };
}

export function resumeExperience(state: ExperienceState): ExperienceState {
  return {
    ...state,
    isPlaying: true,
    isPausedByUser: false,
    isPausedByManualScroll: false,
    lastSfxQueue: [],
  };
}

export function pauseFromManualScroll(state: ExperienceState): ExperienceState {
  if (!state.hasEnteredLab || state.isPausedByManualScroll) return state;
  return {
    ...state,
    isPlaying: false,
    isPausedByManualScroll: true,
    lastSfxQueue: [],
  };
}

export function continueFromCheckpoint(state: ExperienceState): ExperienceState {
  const cleared: ExperienceState = {
    ...state,
    waitingForInteraction: null,
    celebrationRemainingMs: 0,
    isPlaying: true,
    isPausedByUser: false,
    isPausedByManualScroll: false,
  };
  return advanceToNextBeatOrChapter(cleared);
}

export function interactSetInput(
  state: ExperienceState,
  which: 'A' | 'B',
  val: Bit,
): ExperienceState {
  const docState = applySetInput(state.docState, which, val);
  const sfx: SfxEvent[] = [docState.simulationOutput === 1 ? 'logic_gate' : 'select_component'];

  const completedCh3 =
    state.waitingForInteraction === 'ch3_and' && docState.inputA === 1 && docState.inputB === 1;

  if (completedCh3) {
    const beat = getActiveBeat(state);
    return {
      ...state,
      docState,
      waitingForInteraction: null,
      celebrationRemainingMs: beat.celebrationMs ?? 2800,
      isPlaying: true,
      isPausedByManualScroll: false,
      lastSfxQueue: ['logic_gate', 'experiment_success'],
    };
  }

  return {
    ...state,
    docState,
    lastSfxQueue: sfx,
  };
}

export function interactToggleLutBit(
  state: ExperienceState,
  cellIndex: 0 | 1 | 2 | 3,
): { nextState: ExperienceState; changeSummary: string } {
  const { nextState: nextDoc, changeSummary } = applyToggleLutBit(state.docState, cellIndex);
  const beat = getActiveBeat(state);
  const completedCh4 = state.waitingForInteraction === 'ch4_lut';

  return {
    changeSummary,
    nextState: {
      ...state,
      docState: nextDoc,
      waitingForInteraction: completedCh4 ? null : state.waitingForInteraction,
      celebrationRemainingMs: completedCh4 ? (beat.celebrationMs ?? 3000) : state.celebrationRemainingMs,
      isPlaying: completedCh4 ? true : state.isPlaying,
      isPausedByManualScroll: false,
      lastSfxQueue: completedCh4 ? ['lut_config', 'experiment_success'] : ['lut_config'],
    },
  };
}

export function interactResetLutPreset(
  state: ExperienceState,
  preset: 'AND' | 'XOR',
): ExperienceState {
  return {
    ...state,
    docState: applyResetLutToPreset(state.docState, preset),
    lastSfxQueue: ['lut_config'],
  };
}

export function interactToggleFlipFlopD(
  state: ExperienceState,
  nextD?: Bit,
): ExperienceState {
  return {
    ...state,
    docState: applyToggleFlipFlopD(state.docState, nextD),
    lastSfxQueue: ['select_component'],
  };
}

export function interactPulseClock(state: ExperienceState): ExperienceState {
  const nextDoc = applyPulseClock(state.docState);
  const beat = getActiveBeat(state);
  const completedCh5 = state.waitingForInteraction === 'ch5_ff';

  return {
    ...state,
    docState: nextDoc,
    waitingForInteraction: completedCh5 ? null : state.waitingForInteraction,
    celebrationRemainingMs: completedCh5 ? (beat.celebrationMs ?? 2800) : state.celebrationRemainingMs,
    isPlaying: completedCh5 ? true : state.isPlaying,
    isPausedByManualScroll: false,
    lastSfxQueue: completedCh5 ? ['clock_pulse', 'experiment_success'] : ['clock_pulse'],
  };
}

export function interactConnectBlocks(
  state: ExperienceState,
  connected = true,
): ExperienceState {
  const nextDoc = applyConnectBlocks(state.docState, connected);
  const beat = getActiveBeat(state);
  const completedCh6 = state.waitingForInteraction === 'ch6_route' && connected;

  return {
    ...state,
    docState: nextDoc,
    waitingForInteraction: completedCh6 ? null : state.waitingForInteraction,
    celebrationRemainingMs: completedCh6 ? (beat.celebrationMs ?? 2800) : state.celebrationRemainingMs,
    isPlaying: completedCh6 ? true : state.isPlaying,
    isPausedByManualScroll: false,
    lastSfxQueue: connected ? ['routing_connect', 'signal_travel', ...(completedCh6 ? (['experiment_success'] as SfxEvent[]) : [])] : ['select_component'],
  };
}

export function interactStepReconfig(
  state: ExperienceState,
  stage: ReconfigStage,
): ExperienceState {
  const nextDoc = applyReconfigStep(state.docState, stage);
  const beat = getActiveBeat(state);
  const completedCh7 = state.waitingForInteraction === 'ch7_reconfig' && stage >= 5;

  return {
    ...state,
    docState: nextDoc,
    waitingForInteraction: completedCh7 ? null : state.waitingForInteraction,
    celebrationRemainingMs: completedCh7 ? (beat.celebrationMs ?? 4200) : state.celebrationRemainingMs,
    isPlaying: completedCh7 ? true : state.isPlaying,
    isPausedByManualScroll: false,
    lastSfxQueue:
      stage === 1
        ? ['reconfigure']
        : stage === 5
          ? ['experiment_success']
          : stage === 3
            ? ['lut_config']
            : stage === 4
              ? ['routing_connect']
              : [],
  };
}

export function deriveExperienceVisuals(state: ExperienceState): PersistentSceneModel {
  return deriveSceneVisualModel(state.docState);
}

export { CHAPTERS };
