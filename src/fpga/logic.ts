import type {
  Bit,
  BlockType,
  EvaluationResult,
  FabricBlock,
  FabricState,
  FlipFlopSample,
  PropagationStep,
} from './types';

export const LUT_PRESETS: Record<string, [Bit, Bit, Bit, Bit]> = {
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  XOR: [0, 1, 1, 0],
  NAND: [1, 1, 1, 0],
  NOR: [1, 0, 0, 0],
  XNOR: [1, 0, 0, 1],
  BUF_A: [0, 0, 1, 1],
  INV_A: [1, 1, 0, 0],
  A_AND_NOT_B: [0, 0, 1, 0],
};

export function coordKey(row: number, col: number): string {
  return `${row}_${col}`;
}

export function formatBlockId(row: number, col: number, type: BlockType): string {
  const r = String(row).padStart(2, '0');
  const c = String(col).padStart(2, '0');
  if (type === 'INPUT' || type === 'OUTPUT') {
    return `IO_${r}_${c}`;
  }
  return `CLB_${r}_${c}`;
}

export function evalLut2(bits: readonly [Bit, Bit, Bit, Bit], a: Bit, b: Bit): Bit {
  const index = (a << 1) | b;
  return bits[index] ?? 0;
}

export function identifyLutFunction(bits: readonly [Bit, Bit, Bit, Bit]): string {
  const code = bits.join('');
  switch (code) {
    case '0000':
      return 'CONST 0';
    case '1111':
      return 'CONST 1';
    case '0001':
      return 'AND (A & B)';
    case '0111':
      return 'OR (A | B)';
    case '0110':
      return 'XOR (A ^ B)';
    case '1110':
      return 'NAND ~(A & B)';
    case '1000':
      return 'NOR ~(A | B)';
    case '1001':
      return 'XNOR ~(A ^ B)';
    case '0011':
      return 'PASS A';
    case '1100':
      return 'NOT A (~A)';
    case '0101':
      return 'PASS B';
    case '1010':
      return 'NOT B (~B)';
    case '0010':
      return 'A & ~B';
    case '0100':
      return '~A & B';
    case '1011':
      return 'A | ~B';
    case '1101':
      return '~A | B';
    default:
      return `LUT (${code})`;
  }
}

export interface LutTruthRow {
  a: Bit;
  b: Bit;
  address: string;
  index: number;
  out: Bit;
}

export function generateLutTruthTable(bits: readonly [Bit, Bit, Bit, Bit]): LutTruthRow[] {
  const rows: LutTruthRow[] = [];
  for (let a = 0 as Bit; a <= 1; a = (a + 1) as Bit) {
    for (let b = 0 as Bit; b <= 1; b = (b + 1) as Bit) {
      const index = (a << 1) | b;
      rows.push({
        a,
        b,
        address: `${a}${b}`,
        index,
        out: bits[index],
      });
    }
    if (a === 1) break;
  }
  return rows;
}

export function computeBlockCombinationalOutput(
  block: FabricBlock,
  inA: Bit,
  inB: Bit,
): { out: Bit; operation: string } {
  switch (block.type) {
    case 'INPUT':
      return { out: block.inputValue, operation: `IN = ${block.inputValue}` };
    case 'OUTPUT':
      return { out: inA, operation: `OUT = ${inA}` };
    case 'AND': {
      const out = (inA & inB) as Bit;
      return { out, operation: `${inA} AND ${inB} → ${out}` };
    }
    case 'XOR': {
      const out = (inA ^ inB) as Bit;
      return { out, operation: `${inA} XOR ${inB} → ${out}` };
    }
    case 'INV': {
      const out = (inA === 1 ? 0 : 1) as Bit;
      return { out, operation: `NOT ${inA} → ${out}` };
    }
    case 'FF':
      return { out: block.ffState, operation: `DFF Q = ${block.ffState}` };
    case 'LUT': {
      if (block.useFlipFlop) {
        return { out: block.ffState, operation: `LUT+FF Q = ${block.ffState}` };
      }
      const out = evalLut2(block.lutBits, inA, inB);
      const fn = identifyLutFunction(block.lutBits).split(' ')[0];
      return { out, operation: `${fn}(${inA},${inB}) → ${out}` };
    }
    case 'EMPTY':
    default:
      return { out: 0, operation: 'IDLE' };
  }
}

export function evaluateFabric(state: FabricState): EvaluationResult {
  const nextBlocks: Record<string, FabricBlock> = {};
  for (const [k, b] of Object.entries(state.blocks)) {
    nextBlocks[k] = {
      ...b,
      lastInputs: { ...b.lastInputs },
      lutBits: [...b.lutBits] as [Bit, Bit, Bit, Bit],
    };
  }

  const blockById = new Map<string, FabricBlock>();
  for (const b of Object.values(nextBlocks)) {
    blockById.set(b.id, b);
  }

  // Build combinational adjacency list (FF breaks combinational paths)
  const incomingByBlock = new Map<string, { inA?: string; inB?: string; routeA?: string; routeB?: string }>();
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const b of Object.values(nextBlocks)) {
    if (b.type !== 'EMPTY') {
      adj.set(b.id, []);
      inDegree.set(b.id, 0);
      incomingByBlock.set(b.id, {});
    }
  }

  for (const r of state.routes) {
    const src = blockById.get(r.from.blockId);
    const dst = blockById.get(r.to.blockId);
    if (!src || !dst || src.type === 'EMPTY' || dst.type === 'EMPTY') continue;

    const inc = incomingByBlock.get(dst.id)!;
    if (r.to.pin === 'inA') {
      inc.inA = src.id;
      inc.routeA = r.id;
    } else if (r.to.pin === 'inB') {
      inc.inB = src.id;
      inc.routeB = r.id;
    }

    // Sequential blocks break combinational cycles; evaluate FF outputs as sources first
    if (dst.type !== 'FF' && !(dst.type === 'LUT' && dst.useFlipFlop)) {
      adj.get(src.id)?.push(dst.id);
      inDegree.set(dst.id, (inDegree.get(dst.id) ?? 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  // Deterministic ordering by row, col
  queue.sort((a, b) => a.localeCompare(b));

  const topoOrder: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    topoOrder.push(id);
    const neighbors = adj.get(id) ?? [];
    for (const n of neighbors) {
      const nextDeg = (inDegree.get(n) ?? 1) - 1;
      inDegree.set(n, nextDeg);
      if (nextDeg === 0) {
        queue.push(n);
        queue.sort((a, b) => a.localeCompare(b));
      }
    }
  }

  const activeCount = Array.from(inDegree.keys()).length;
  const hasCycle = topoOrder.length < activeCount;

  // Also include any remaining sequential blocks so their input latches are updated
  for (const id of inDegree.keys()) {
    if (!topoOrder.includes(id)) {
      topoOrder.push(id);
    }
  }

  const steps: PropagationStep[] = [];
  let stepIndex = 0;

  for (const id of topoOrder) {
    const block = blockById.get(id);
    if (!block) continue;
    const inc = incomingByBlock.get(id) ?? {};
    const inA: Bit = inc.inA ? (blockById.get(inc.inA)?.outputValue ?? 0) : 0;
    const inB: Bit = inc.inB ? (blockById.get(inc.inB)?.outputValue ?? 0) : 0;
    block.lastInputs = { a: inA, b: inB };

    const { out, operation } = computeBlockCombinationalOutput(block, inA, inB);
    block.outputValue = out;
    block.active = block.type !== 'EMPTY';

    const primaryRoute = state.routes.find((r) => r.id === (inc.routeA ?? inc.routeB));
    steps.push({
      order: stepIndex++,
      routeId: primaryRoute?.id,
      blockId: block.id,
      blockLabel: block.label,
      blockType: block.type,
      operation,
      inA,
      inB,
      out,
      path: primaryRoute ? primaryRoute.path : [{ row: block.row, col: block.col }],
    });
  }

  const nextRoutes = state.routes.map((r) => {
    const src = blockById.get(r.from.blockId);
    return {
      ...r,
      signalValue: src ? src.outputValue : (0 as Bit),
    };
  });

  return {
    nextState: {
      ...state,
      blocks: nextBlocks,
      routes: nextRoutes,
    },
    steps,
    hasCycle,
  };
}

export function clockFabric(state: FabricState): EvaluationResult {
  // First evaluate combinational inputs feeding any FF
  const preEval = evaluateFabric(state);
  const nextBlocks: Record<string, FabricBlock> = {};
  for (const [k, b] of Object.entries(preEval.nextState.blocks)) {
    const copy = { ...b };
    if (copy.type === 'FF') {
      copy.ffState = copy.lastInputs.a;
    } else if (copy.type === 'LUT' && copy.useFlipFlop) {
      copy.ffState = evalLut2(copy.lutBits, copy.lastInputs.a, copy.lastInputs.b);
    }
    nextBlocks[k] = copy;
  }

  return evaluateFabric({
    ...preEval.nextState,
    blocks: nextBlocks,
    clockCount: state.clockCount + 1,
  });
}

export function stepDFlipFlop(
  prevQ: Bit,
  input: { d: Bit; clkPrev: Bit; clkNext: Bit; rst: Bit },
): { q: Bit; qBar: Bit; edgeTriggered: boolean } {
  if (input.rst === 1) {
    return { q: 0, qBar: 1, edgeTriggered: false };
  }
  const risingEdge = input.clkPrev === 0 && input.clkNext === 1;
  const q: Bit = risingEdge ? input.d : prevQ;
  return {
    q,
    qBar: (q === 1 ? 0 : 1) as Bit,
    edgeTriggered: risingEdge,
  };
}

export function buildInitialFlipFlopSamples(): FlipFlopSample[] {
  return [
    { cycle: 0, clk: 0, d: 0, rst: 0, q: 0, qBar: 1, edgeTriggered: false },
    { cycle: 1, clk: 1, d: 1, rst: 0, q: 1, qBar: 0, edgeTriggered: true },
    { cycle: 2, clk: 0, d: 0, rst: 0, q: 1, qBar: 0, edgeTriggered: false },
    { cycle: 3, clk: 1, d: 0, rst: 0, q: 0, qBar: 1, edgeTriggered: true },
  ];
}

export function describeLutChange(
  prevBits: readonly [Bit, Bit, Bit, Bit],
  nextBits: readonly [Bit, Bit, Bit, Bit],
): { summary: string; changedAddresses: string[]; functionName: string } {
  const addresses = ['00', '01', '10', '11'];
  const changedAddresses: string[] = [];
  for (let i = 0; i < 4; i++) {
    if (prevBits[i] !== nextBits[i]) {
      changedAddresses.push(`${addresses[i]} (${prevBits[i]} → ${nextBits[i]})`);
    }
  }
  const functionName = identifyLutFunction(nextBits);
  if (changedAddresses.length === 0) {
    return {
      summary: `Configuration unchanged: the 4 stored bits [${nextBits.join('')}] implement ${functionName}.`,
      changedAddresses,
      functionName,
    };
  }
  return {
    summary: `Rewrote ${changedAddresses.length === 1 ? 'memory cell' : 'memory cells'} ${changedAddresses.join(', ')}. With no hardware rewiring, the LUT now evaluates ${functionName}.`,
    changedAddresses,
    functionName,
  };
}

