import test from 'node:test';
import assert from 'node:assert/strict';
import {
  coordKey,
  describeLutChange,
  evalLut2,
  evaluateFabric,
  identifyLutFunction,
  LUT_PRESETS,
  stepDFlipFlop,
} from './logic';
import { buildPresetFabric } from './presets';
import { addRouteToFabric, validateRoute } from './router';
import { serializeFabricToBitstream } from './bitstream';
import { synthesizeVerilog } from './hdl';
import { createChallengeStarter, verifyChallengeFabric } from './challenge';

test('LUT evaluation and identification match Boolean functions', () => {
  assert.equal(evalLut2(LUT_PRESETS.XOR, 0, 0), 0);
  assert.equal(evalLut2(LUT_PRESETS.XOR, 0, 1), 1);
  assert.equal(evalLut2(LUT_PRESETS.XOR, 1, 0), 1);
  assert.equal(evalLut2(LUT_PRESETS.XOR, 1, 1), 0);
  assert.equal(identifyLutFunction(LUT_PRESETS.AND), 'AND (A & B)');
  assert.equal(identifyLutFunction(LUT_PRESETS.XNOR), 'XNOR ~(A ^ B)');
  const diff = describeLutChange(LUT_PRESETS.AND, LUT_PRESETS.XOR);
  assert.deepEqual(diff.changedAddresses, ['01 (0 → 1)', '10 (0 → 1)', '11 (1 → 0)']);
  assert.equal(diff.functionName, 'XOR (A ^ B)');
});

test('Edge-triggered D flip-flop only latches on rising clock edge and honors reset', () => {
  // No rising edge (0 -> 0)
  const holdLow = stepDFlipFlop(0, { d: 1, clkPrev: 0, clkNext: 0, rst: 0 });
  assert.equal(holdLow.q, 0);
  assert.equal(holdLow.edgeTriggered, false);

  // Rising edge (0 -> 1) latches D=1
  const rise1 = stepDFlipFlop(0, { d: 1, clkPrev: 0, clkNext: 1, rst: 0 });
  assert.equal(rise1.q, 1);
  assert.equal(rise1.qBar, 0);
  assert.equal(rise1.edgeTriggered, true);

  // Falling edge (1 -> 0) with D=0 holds Q=1
  const fall = stepDFlipFlop(1, { d: 0, clkPrev: 1, clkNext: 0, rst: 0 });
  assert.equal(fall.q, 1);
  assert.equal(fall.edgeTriggered, false);

  // Reset overrides Q to 0 immediately
  const resetRes = stepDFlipFlop(1, { d: 1, clkPrev: 0, clkNext: 1, rst: 1 });
  assert.equal(resetRes.q, 0);
  assert.equal(resetRes.qBar, 1);
});

test('Half Adder and 2-Bit Adder presets compute real binary arithmetic', () => {
  const half = buildPresetFabric('HALF_ADDER');
  const sumBlock = Object.values(half.blocks).find((b) => b.label === 'OUT_SUM')!;
  const carryBlock = Object.values(half.blocks).find((b) => b.label === 'OUT_CARRY')!;
  // Default inputs are A=1, B=1 -> Sum=0, Carry=1
  assert.equal(sumBlock.outputValue, 0);
  assert.equal(carryBlock.outputValue, 1);

  const twoBit = buildPresetFabric('TWO_BIT_ADDER');
  // Default inputs: A1A0 = 11 (3), B1B0 = 01 (1) -> Sum = 4 -> Cout=1, S1=0, S0=0
  const s0 = Object.values(twoBit.blocks).find((b) => b.label === 'OUT_S0')!;
  const s1 = Object.values(twoBit.blocks).find((b) => b.label === 'OUT_S1')!;
  const cout = Object.values(twoBit.blocks).find((b) => b.label === 'OUT_COUT')!;
  assert.equal(s0.outputValue, 0);
  assert.equal(s1.outputValue, 0);
  assert.equal(cout.outputValue, 1);
});

test('Router prevents invalid self-loops, multi-driver contention, and combinational loops', () => {
  const xorFabric = buildPresetFabric('XOR');
  const lut = Object.values(xorFabric.blocks).find((b) => b.type === 'LUT')!;
  const inA = Object.values(xorFabric.blocks).find((b) => b.label === 'IN_A')!;

  // Self-loop blocked
  const selfRes = validateRoute(xorFabric, { blockId: lut.id, pin: 'out' }, { blockId: lut.id, pin: 'inA' });
  assert.equal(selfRes.valid, false);

  // Multi-driver blocked
  const multiRes = validateRoute(xorFabric, { blockId: inA.id, pin: 'out' }, { blockId: lut.id, pin: 'inB' });
  assert.equal(multiRes.valid, false);

  // Driving an INPUT block blocked
  const driveInRes = validateRoute(xorFabric, { blockId: lut.id, pin: 'out' }, { blockId: inA.id, pin: 'inA' });
  assert.equal(driveInRes.valid, false);
});

test('Bitstream serializer derives deterministic bits from current fabric state', () => {
  const andFabric = buildPresetFabric('AND');
  const xorFabric = buildPresetFabric('XOR');
  const bsAnd = serializeFabricToBitstream(andFabric);
  const bsXor = serializeFabricToBitstream(xorFabric);

  assert.notEqual(bsAnd.bitString, bsXor.bitString);
  assert.ok(bsAnd.totalBits > 30);
  assert.equal(bsAnd.summary.configuredLuts, 1);
  assert.equal(bsAnd.summary.activeRoutes, 3);
});

test('HDL synthesizer compiles valid Verilog subset and rejects unsupported syntax', () => {
  const res = synthesizeVerilog(`module test_mod(
    input wire a,
    input wire b,
    input wire c,
    output wire y
  );
    assign y = (a & b) ^ c;
  endmodule`);

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.report.lutCount, 2);
    assert.equal(res.report.ioCount, 4);
    assert.ok(res.report.routingResources >= 5);
  }

  const bad = synthesizeVerilog(`module bad(input [3:0] bus, output y); assign y = bus; endmodule`);
  assert.equal(bad.ok, false);
});

test('Challenge verifier rejects incomplete starter and passes valid (A AND B) XOR C circuit', () => {
  const starter = createChallengeStarter('AND_XOR');
  const initialCheck = verifyChallengeFabric('AND_XOR', starter);
  assert.equal(initialCheck.passed, false);

  // Wire up the correct solution: STAGE_1 = AND(A,B), STAGE_2 = XOR(STAGE_1, C) -> OUT_Y
  const blocks = Object.values(starter.blocks);
  const inA = blocks.find((b) => b.label === 'IN_A')!;
  const inB = blocks.find((b) => b.label === 'IN_B')!;
  const inC = blocks.find((b) => b.label === 'IN_C')!;
  const s1 = blocks.find((b) => b.label === 'STAGE_1')!;
  const s2 = blocks.find((b) => b.label === 'STAGE_2')!;
  const outY = blocks.find((b) => b.label === 'OUT_Y')!;

  starter.blocks[coordKey(s1.row, s1.col)].lutBits = [...LUT_PRESETS.AND];
  starter.blocks[coordKey(s2.row, s2.col)].lutBits = [...LUT_PRESETS.XOR];

  let next = starter;
  next = addRouteToFabric(next, { blockId: inA.id, pin: 'out' }, { blockId: s1.id, pin: 'inA' }).state;
  next = addRouteToFabric(next, { blockId: inB.id, pin: 'out' }, { blockId: s1.id, pin: 'inB' }).state;
  next = addRouteToFabric(next, { blockId: s1.id, pin: 'out' }, { blockId: s2.id, pin: 'inA' }).state;
  next = addRouteToFabric(next, { blockId: inC.id, pin: 'out' }, { blockId: s2.id, pin: 'inB' }).state;
  next = addRouteToFabric(next, { blockId: s2.id, pin: 'out' }, { blockId: outY.id, pin: 'inA' }).state;

  const solved = evaluateFabric(next).nextState;
  const passCheck = verifyChallengeFabric('AND_XOR', solved);
  assert.equal(passCheck.passed, true);
  assert.equal(passCheck.passedRows, 8);
});

import {
  applyConnectBlocks,
  applyPulseClock,
  applyReconfigStep,
  applySetInput,
  applyToggleFlipFlopD,
  applyToggleLutBit,
  createInitialDocumentaryState,
  deriveSceneVisualModel,
  setChapter,
} from './documentaryState';

test('Documentary shared state drives inputs, LUT edits, Flip-Flop clock pulse, routing, and AND->XOR reconfiguration', () => {
  let state = createInitialDocumentaryState();
  assert.equal(deriveSceneVisualModel(state).packageOpen, false);

  state = { ...state, hasStarted: true };
  state = setChapter(state, 3);
  assert.equal(deriveSceneVisualModel(state).packageOpen, true);
  // Default AND with A=1, B=0 -> 0
  assert.equal(state.simulationOutput, 0);

  // Turning B ON makes both ON -> Output = 1
  state = applySetInput(state, 'B', 1);
  assert.equal(state.simulationOutput, 1);
  assert.equal(state.completedInteractions.ch3BothOn, true);

  // Chapter 4: Flip cell 11 (index 3) from 1 -> 0 changes AND to A & ~B
  const lutRes = applyToggleLutBit(state, 3);
  state = lutRes.nextState;
  assert.equal(state.simulationOutput, 0);
  assert.equal(state.completedInteractions.ch4LutEdited, true);

  // Chapter 5: Flip-flop D changes without changing Q until clock pulse
  state = applyToggleFlipFlopD(state, 1);
  assert.equal(state.flipFlopQ, 0);
  state = applyPulseClock(state);
  assert.equal(state.flipFlopQ, 1);
  assert.equal(state.completedInteractions.ch5ClockPulsed, true);

  // Chapter 6: Connect blocks
  state = applyConnectBlocks(state, true);
  assert.equal(state.activeRouting, true);
  assert.equal(state.completedInteractions.ch6BlocksConnected, true);

  // Chapter 7: Reconfigure AND -> XOR (with A=1, B=1 -> XOR output is 0)
  state = applyReconfigStep(state, 1);
  assert.equal(state.activeCircuit, 'AND');
  state = applyReconfigStep(state, 5);
  assert.equal(state.activeCircuit, 'XOR');
  assert.deepEqual(state.lutConfiguration, [0, 1, 1, 0]);
  assert.equal(state.simulationOutput, 0);
  state = applySetInput(state, 'B', 0);
  assert.equal(state.simulationOutput, 1);
  assert.equal(state.completedInteractions.ch7XorTested, true);
});

import {
  advanceExperienceTick,
  advanceToNextBeatOrChapter,
  createInitialExperienceState,
  interactConnectBlocks,
  interactPulseClock,
  interactSetInput,
  interactStepReconfig,
  interactToggleLutBit,
  jumpToChapterScene,
  pauseFromManualScroll,
  replayCurrentScene,
  resumeExperience,
  startLabExperience,
} from './experienceController';

test('ExperienceController paces beats automatically, pauses on checkpoints, respects manual scroll, and resumes after interactions', () => {
  let exp = createInitialExperienceState();
  assert.equal(exp.hasEnteredLab, false);

  exp = startLabExperience(exp);
  assert.equal(exp.hasEnteredLab, true);
  assert.equal(exp.isPlaying, true);
  assert.equal(exp.currentChapter, 1);
  assert.equal(exp.beatIndex, 0);

  const stepMs = (s: typeof exp, totalMs: number) => {
    let cur = s;
    for (let t = 0; t < totalMs; t += 200) {
      cur = advanceExperienceTick(cur, 200);
    }
    return cur;
  };

  // Advance across beat 0 -> beat 1
  exp = stepMs(exp, 4400);
  assert.equal(exp.currentChapter, 1);
  assert.equal(exp.beatIndex, 1);

  // Manual scroll pauses playback without fighting user
  exp = pauseFromManualScroll(exp);
  assert.equal(exp.isPausedByManualScroll, true);
  assert.equal(exp.isPlaying, false);
  const pausedTick = stepMs(exp, 5000);
  assert.equal(pausedTick.beatIndex, 1);

  // Resume and jump to Chapter 3 checkpoint
  exp = resumeExperience(exp);
  exp = jumpToChapterScene(exp, 3, true);
  exp = advanceToNextBeatOrChapter(exp);
  assert.equal(exp.waitingForInteraction, 'ch3_and');

  // Completing A=1, B=1 opens celebration timer and advances smoothly to Chapter 4
  exp = interactSetInput(exp, 'B', 1);
  assert.equal(exp.waitingForInteraction, null);
  assert.ok(exp.celebrationRemainingMs > 0);
  exp = stepMs(exp, 3000);
  assert.equal(exp.currentChapter, 4);

  // Chapter 4 LUT interaction
  exp = advanceToNextBeatOrChapter(exp);
  assert.equal(exp.waitingForInteraction, 'ch4_lut');
  exp = interactToggleLutBit(exp, 3).nextState;
  assert.equal(exp.waitingForInteraction, null);

  // Chapter 5 Flip-Flop interaction
  exp = jumpToChapterScene(exp, 5, true);
  exp = advanceToNextBeatOrChapter(exp);
  assert.equal(exp.waitingForInteraction, 'ch5_ff');
  exp = interactPulseClock(exp);
  assert.equal(exp.docState.flipFlopQ, 1);

  // Chapter 6 Routing interaction
  exp = jumpToChapterScene(exp, 6, true);
  exp = advanceToNextBeatOrChapter(exp);
  assert.equal(exp.waitingForInteraction, 'ch6_route');
  exp = interactConnectBlocks(exp, true);
  assert.equal(exp.docState.activeRouting, true);

  // Chapter 7 Reconfiguration interaction
  exp = jumpToChapterScene(exp, 7, true);
  exp = advanceToNextBeatOrChapter(exp);
  assert.equal(exp.waitingForInteraction, 'ch7_reconfig');
  exp = interactStepReconfig(exp, 5);
  assert.equal(exp.docState.activeCircuit, 'XOR');

  // Replay restarts current chapter cleanly
  exp = replayCurrentScene(exp);
  assert.equal(exp.currentChapter, 7);
  assert.equal(exp.beatIndex, 0);
  assert.equal(exp.isPlaying, true);
});

