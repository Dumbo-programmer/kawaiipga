import { coordKey, evaluateFabric, formatBlockId, LUT_PRESETS } from './logic';
import { createEmptyFabric } from './presets';
import type { Bit, FabricBlock, FabricState } from './types';

export type ChallengeId = 'AND_XOR' | 'TWO_BIT_ADDER';

export interface ChallengeTruthRow {
  inputs: Record<string, Bit>;
  expected: Record<string, Bit>;
  actual: Record<string, Bit>;
  pass: boolean;
}

export interface ChallengeVerificationResult {
  passed: boolean;
  rows: ChallengeTruthRow[];
  passedRows: number;
  totalRows: number;
  diagnostics: string[];
}

export function createChallengeStarter(challengeId: ChallengeId): FabricState {
  const fabric = createEmptyFabric('CUSTOM');

  const put = (row: number, col: number, type: FabricBlock['type'], label: string, lutBits?: [Bit, Bit, Bit, Bit]) => {
    const id = formatBlockId(row, col, type);
    fabric.blocks[coordKey(row, col)] = {
      id,
      row,
      col,
      type,
      label,
      lutBits: lutBits ?? [0, 0, 0, 0],
      useFlipFlop: false,
      ffState: 0,
      inputValue: 0,
      lastInputs: { a: 0, b: 0 },
      outputValue: 0,
      active: true,
    };
  };

  if (challengeId === 'AND_XOR') {
    // Provide 3 inputs, 2 starter CLBs, and 1 output for the user to configure and route.
    put(1, 0, 'INPUT', 'IN_A');
    put(3, 0, 'INPUT', 'IN_B');
    put(6, 0, 'INPUT', 'IN_C');
    put(2, 3, 'LUT', 'STAGE_1', [0, 0, 0, 0]);
    put(4, 5, 'LUT', 'STAGE_2', [0, 0, 0, 0]);
    put(4, 7, 'OUTPUT', 'OUT_Y');
    return evaluateFabric(fabric).nextState;
  }

  // TWO_BIT_ADDER starter: 4 inputs (A0, B0, A1, B1) + 3 outputs (S0, S1, Cout)
  put(0, 0, 'INPUT', 'IN_A0');
  put(2, 0, 'INPUT', 'IN_B0');
  put(5, 0, 'INPUT', 'IN_A1');
  put(7, 0, 'INPUT', 'IN_B1');
  put(1, 3, 'LUT', 'CLB_S0', LUT_PRESETS.XOR);
  put(3, 3, 'LUT', 'CLB_C0', LUT_PRESETS.AND);
  put(1, 7, 'OUTPUT', 'OUT_S0');
  put(5, 7, 'OUTPUT', 'OUT_S1');
  put(7, 7, 'OUTPUT', 'OUT_COUT');
  return evaluateFabric(fabric).nextState;
}

export function verifyChallengeFabric(
  challengeId: ChallengeId,
  fabric: FabricState,
): ChallengeVerificationResult {
  const blocks = Object.values(fabric.blocks);
  const findByLabel = (prefix: string) =>
    blocks.find((b) => b.label.toUpperCase() === prefix.toUpperCase());

  const diagnostics: string[] = [];

  if (challengeId === 'AND_XOR') {
    const inA = findByLabel('IN_A');
    const inB = findByLabel('IN_B');
    const inC = findByLabel('IN_C');
    const outY = findByLabel('OUT_Y');

    if (!inA || !inB || !inC || !outY) {
      diagnostics.push('Required I/O blocks (IN_A, IN_B, IN_C, OUT_Y) must remain on the fabric.');
      return { passed: false, rows: [], passedRows: 0, totalRows: 8, diagnostics };
    }

    const outDriven = fabric.routes.some((r) => r.to.blockId === outY.id);
    if (!outDriven) {
      diagnostics.push('OUT_Y has no incoming route connected to its input pin.');
    }

    const rows: ChallengeTruthRow[] = [];
    for (let a = 0 as Bit; a <= 1; a = (a + 1) as Bit) {
      for (let b = 0 as Bit; b <= 1; b = (b + 1) as Bit) {
        for (let c = 0 as Bit; c <= 1; c = (c + 1) as Bit) {
          const testState: FabricState = {
            ...fabric,
            blocks: { ...fabric.blocks },
          };
          testState.blocks[coordKey(inA.row, inA.col)] = { ...inA, inputValue: a };
          testState.blocks[coordKey(inB.row, inB.col)] = { ...inB, inputValue: b };
          testState.blocks[coordKey(inC.row, inC.col)] = { ...inC, inputValue: c };

          const evalRes = evaluateFabric(testState);
          const actualY = evalRes.nextState.blocks[coordKey(outY.row, outY.col)].outputValue;
          const expectedY = ((a & b) ^ c) as Bit;

          rows.push({
            inputs: { A: a, B: b, C: c },
            expected: { Y: expectedY },
            actual: { Y: actualY },
            pass: actualY === expectedY,
          });
          if (c === 1) break;
        }
        if (b === 1) break;
      }
      if (a === 1) break;
    }

    const passedRows = rows.filter((r) => r.pass).length;
    if (passedRows < 8 && outDriven) {
      diagnostics.push(`Truth table mismatch: ${passedRows}/8 input vectors produced expected Y = (A AND B) XOR C.`);
    }
    return {
      passed: passedRows === 8 && outDriven,
      rows,
      passedRows,
      totalRows: 8,
      diagnostics,
    };
  }

  // TWO_BIT_ADDER
  const a0 = findByLabel('IN_A0');
  const b0 = findByLabel('IN_B0');
  const a1 = findByLabel('IN_A1');
  const b1 = findByLabel('IN_B1');
  const outS0 = findByLabel('OUT_S0');
  const outS1 = findByLabel('OUT_S1');
  const outCout = findByLabel('OUT_COUT');

  if (!a0 || !b0 || !a1 || !b1 || !outS0 || !outS1 || !outCout) {
    diagnostics.push('Required I/O blocks (IN_A0, IN_B0, IN_A1, IN_B1, OUT_S0, OUT_S1, OUT_COUT) must remain on the fabric.');
    return { passed: false, rows: [], passedRows: 0, totalRows: 16, diagnostics };
  }

  const rows: ChallengeTruthRow[] = [];
  for (let va = 0; va < 4; va++) {
    for (let vb = 0; vb < 4; vb++) {
      const bitA0 = (va & 1) as Bit;
      const bitA1 = ((va >> 1) & 1) as Bit;
      const bitB0 = (vb & 1) as Bit;
      const bitB1 = ((vb >> 1) & 1) as Bit;

      const testState: FabricState = {
        ...fabric,
        blocks: { ...fabric.blocks },
      };
      testState.blocks[coordKey(a0.row, a0.col)] = { ...a0, inputValue: bitA0 };
      testState.blocks[coordKey(a1.row, a1.col)] = { ...a1, inputValue: bitA1 };
      testState.blocks[coordKey(b0.row, b0.col)] = { ...b0, inputValue: bitB0 };
      testState.blocks[coordKey(b1.row, b1.col)] = { ...b1, inputValue: bitB1 };

      const evalRes = evaluateFabric(testState);
      const actS0 = evalRes.nextState.blocks[coordKey(outS0.row, outS0.col)].outputValue;
      const actS1 = evalRes.nextState.blocks[coordKey(outS1.row, outS1.col)].outputValue;
      const actCout = evalRes.nextState.blocks[coordKey(outCout.row, outCout.col)].outputValue;

      const sum = va + vb;
      const expS0 = (sum & 1) as Bit;
      const expS1 = ((sum >> 1) & 1) as Bit;
      const expCout = ((sum >> 2) & 1) as Bit;

      rows.push({
        inputs: { A1: bitA1, A0: bitA0, B1: bitB1, B0: bitB0 },
        expected: { Cout: expCout, S1: expS1, S0: expS0 },
        actual: { Cout: actCout, S1: actS1, S0: actS0 },
        pass: actS0 === expS0 && actS1 === expS1 && actCout === expCout,
      });
    }
  }

  const passedRows = rows.filter((r) => r.pass).length;
  if (passedRows < 16) {
    diagnostics.push(`2-bit adder verification: ${passedRows}/16 combinations match (A1A0 + B1B0).`);
  }
  return {
    passed: passedRows === 16,
    rows,
    passedRows,
    totalRows: 16,
    diagnostics,
  };
}
