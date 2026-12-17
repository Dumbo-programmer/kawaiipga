import { coordKey, evaluateFabric, formatBlockId, LUT_PRESETS } from './logic';
import { computeManhattanRoute } from './router';
import type { Bit, BlockType, FabricBlock, FabricState, PresetName, RouteConnection } from './types';

export function createEmptyFabric(preset: PresetName = 'CUSTOM'): FabricState {
  const blocks: Record<string, FabricBlock> = {};
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const id = formatBlockId(row, col, 'EMPTY');
      blocks[coordKey(row, col)] = {
        id,
        row,
        col,
        type: 'EMPTY',
        label: id,
        lutBits: [0, 0, 0, 0],
        useFlipFlop: false,
        ffState: 0,
        inputValue: 0,
        lastInputs: { a: 0, b: 0 },
        outputValue: 0,
        active: false,
      };
    }
  }
  return {
    gridSize: 8,
    blocks,
    routes: [],
    preset,
    clockCount: 0,
  };
}

function setBlock(
  fabric: FabricState,
  row: number,
  col: number,
  type: BlockType,
  label: string,
  opts?: {
    lutBits?: [Bit, Bit, Bit, Bit];
    inputValue?: Bit;
    useFlipFlop?: boolean;
  },
): string {
  const key = coordKey(row, col);
  const id = formatBlockId(row, col, type);
  fabric.blocks[key] = {
    id,
    row,
    col,
    type,
    label,
    lutBits: opts?.lutBits ? [...opts.lutBits] as [Bit, Bit, Bit, Bit] : [0, 1, 1, 0],
    useFlipFlop: opts?.useFlipFlop ?? false,
    ffState: 0,
    inputValue: opts?.inputValue ?? 0,
    lastInputs: { a: 0, b: 0 },
    outputValue: opts?.inputValue ?? 0,
    active: type !== 'EMPTY',
  };
  return id;
}

function connect(
  fabric: FabricState,
  fromId: string,
  toId: string,
  pin: 'inA' | 'inB',
): void {
  const src = Object.values(fabric.blocks).find((b) => b.id === fromId);
  const dst = Object.values(fabric.blocks).find((b) => b.id === toId);
  if (!src || !dst) return;
  const route: RouteConnection = {
    id: `RTE_${fromId}_${toId}_${pin}`,
    from: { blockId: fromId, pin: 'out' },
    to: { blockId: toId, pin },
    path: computeManhattanRoute(
      { row: src.row, col: src.col },
      { row: dst.row, col: dst.col },
    ),
    signalValue: 0,
  };
  fabric.routes.push(route);
}

export function buildPresetFabric(preset: PresetName): FabricState {
  const fabric = createEmptyFabric(preset);

  if (preset === 'AND' || preset === 'OR' || preset === 'XOR' || preset === 'NAND' || preset === 'NOR') {
    const inA = setBlock(fabric, 2, 1, 'INPUT', 'IN_A', { inputValue: 1 });
    const inB = setBlock(fabric, 5, 1, 'INPUT', 'IN_B', { inputValue: 0 });
    const lut = setBlock(fabric, 3, 4, 'LUT', `LUT_${preset}`, {
      lutBits: LUT_PRESETS[preset],
    });
    const outY = setBlock(fabric, 3, 6, 'OUTPUT', 'OUT_Y');
    connect(fabric, inA, lut, 'inA');
    connect(fabric, inB, lut, 'inB');
    connect(fabric, lut, outY, 'inA');
    return evaluateFabric(fabric).nextState;
  }

  if (preset === 'HALF_ADDER') {
    const inA = setBlock(fabric, 2, 1, 'INPUT', 'IN_A', { inputValue: 1 });
    const inB = setBlock(fabric, 5, 1, 'INPUT', 'IN_B', { inputValue: 1 });
    const lutSum = setBlock(fabric, 2, 4, 'LUT', 'SUM_XOR', { lutBits: LUT_PRESETS.XOR });
    const lutCarry = setBlock(fabric, 5, 4, 'LUT', 'CARRY_AND', { lutBits: LUT_PRESETS.AND });
    const outSum = setBlock(fabric, 2, 6, 'OUTPUT', 'OUT_SUM');
    const outCarry = setBlock(fabric, 5, 6, 'OUTPUT', 'OUT_CARRY');

    connect(fabric, inA, lutSum, 'inA');
    connect(fabric, inB, lutSum, 'inB');
    connect(fabric, inA, lutCarry, 'inA');
    connect(fabric, inB, lutCarry, 'inB');
    connect(fabric, lutSum, outSum, 'inA');
    connect(fabric, lutCarry, outCarry, 'inA');
    return evaluateFabric(fabric).nextState;
  }

  if (preset === 'FULL_ADDER') {
    const inA = setBlock(fabric, 1, 0, 'INPUT', 'IN_A', { inputValue: 1 });
    const inB = setBlock(fabric, 3, 0, 'INPUT', 'IN_B', { inputValue: 1 });
    const inCin = setBlock(fabric, 6, 0, 'INPUT', 'IN_CIN', { inputValue: 1 });

    const xor1 = setBlock(fabric, 2, 2, 'LUT', 'A_XOR_B', { lutBits: LUT_PRESETS.XOR });
    const and1 = setBlock(fabric, 4, 2, 'LUT', 'A_AND_B', { lutBits: LUT_PRESETS.AND });
    const xorSum = setBlock(fabric, 2, 4, 'LUT', 'SUM_XOR', { lutBits: LUT_PRESETS.XOR });
    const and2 = setBlock(fabric, 5, 4, 'LUT', 'CIN_AND_AB', { lutBits: LUT_PRESETS.AND });
    const orCout = setBlock(fabric, 5, 6, 'LUT', 'COUT_OR', { lutBits: LUT_PRESETS.OR });

    const outSum = setBlock(fabric, 2, 7, 'OUTPUT', 'OUT_SUM');
    const outCout = setBlock(fabric, 5, 7, 'OUTPUT', 'OUT_COUT');

    connect(fabric, inA, xor1, 'inA');
    connect(fabric, inB, xor1, 'inB');
    connect(fabric, inA, and1, 'inA');
    connect(fabric, inB, and1, 'inB');

    connect(fabric, xor1, xorSum, 'inA');
    connect(fabric, inCin, xorSum, 'inB');

    connect(fabric, xor1, and2, 'inA');
    connect(fabric, inCin, and2, 'inB');

    connect(fabric, and1, orCout, 'inA');
    connect(fabric, and2, orCout, 'inB');

    connect(fabric, xorSum, outSum, 'inA');
    connect(fabric, orCout, outCout, 'inA');
    return evaluateFabric(fabric).nextState;
  }

  if (preset === 'TWO_BIT_ADDER') {
    const a0 = setBlock(fabric, 0, 0, 'INPUT', 'IN_A0', { inputValue: 1 });
    const b0 = setBlock(fabric, 1, 0, 'INPUT', 'IN_B0', { inputValue: 1 });
    const a1 = setBlock(fabric, 4, 0, 'INPUT', 'IN_A1', { inputValue: 1 });
    const b1 = setBlock(fabric, 6, 0, 'INPUT', 'IN_B1', { inputValue: 0 });

    // Bit 0 half adder
    const s0 = setBlock(fabric, 0, 3, 'LUT', 'S0_XOR', { lutBits: LUT_PRESETS.XOR });
    const c0 = setBlock(fabric, 2, 2, 'LUT', 'C0_AND', { lutBits: LUT_PRESETS.AND });

    // Bit 1 full adder using c0 as Cin
    const x1 = setBlock(fabric, 4, 2, 'LUT', 'A1_XOR_B1', { lutBits: LUT_PRESETS.XOR });
    const g1 = setBlock(fabric, 6, 2, 'LUT', 'A1_AND_B1', { lutBits: LUT_PRESETS.AND });
    const s1 = setBlock(fabric, 4, 4, 'LUT', 'S1_XOR', { lutBits: LUT_PRESETS.XOR });
    const p1c0 = setBlock(fabric, 5, 4, 'LUT', 'P1_AND_C0', { lutBits: LUT_PRESETS.AND });
    const cout = setBlock(fabric, 6, 5, 'LUT', 'COUT_OR', { lutBits: LUT_PRESETS.OR });

    const outS0 = setBlock(fabric, 0, 7, 'OUTPUT', 'OUT_S0');
    const outS1 = setBlock(fabric, 4, 7, 'OUTPUT', 'OUT_S1');
    const outCout = setBlock(fabric, 6, 7, 'OUTPUT', 'OUT_COUT');

    connect(fabric, a0, s0, 'inA');
    connect(fabric, b0, s0, 'inB');
    connect(fabric, a0, c0, 'inA');
    connect(fabric, b0, c0, 'inB');
    connect(fabric, s0, outS0, 'inA');

    connect(fabric, a1, x1, 'inA');
    connect(fabric, b1, x1, 'inB');
    connect(fabric, a1, g1, 'inA');
    connect(fabric, b1, g1, 'inB');

    connect(fabric, x1, s1, 'inA');
    connect(fabric, c0, s1, 'inB');
    connect(fabric, s1, outS1, 'inA');

    connect(fabric, x1, p1c0, 'inA');
    connect(fabric, c0, p1c0, 'inB');
    connect(fabric, g1, cout, 'inA');
    connect(fabric, p1c0, cout, 'inB');
    connect(fabric, cout, outCout, 'inA');

    return evaluateFabric(fabric).nextState;
  }

  // CUSTOM starter
  const inA = setBlock(fabric, 2, 1, 'INPUT', 'IN_A', { inputValue: 1 });
  const inB = setBlock(fabric, 5, 1, 'INPUT', 'IN_B', { inputValue: 0 });
  const lut = setBlock(fabric, 3, 4, 'LUT', 'LUT_CUSTOM', { lutBits: LUT_PRESETS.XOR });
  const outY = setBlock(fabric, 3, 6, 'OUTPUT', 'OUT_Y');
  connect(fabric, inA, lut, 'inA');
  connect(fabric, inB, lut, 'inB');
  connect(fabric, lut, outY, 'inA');
  return evaluateFabric(fabric).nextState;
}
