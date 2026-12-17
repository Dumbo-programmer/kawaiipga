import type { FabricBlock, FabricState, GridCoord, PinRef, RouteConnection } from './types';

export interface RouteValidationResult {
  valid: boolean;
  reason?: string;
}

function getBlockById(state: FabricState, blockId: string): FabricBlock | undefined {
  return Object.values(state.blocks).find((b) => b.id === blockId);
}

function wouldCreateCombinationalCycle(
  state: FabricState,
  fromId: string,
  toId: string,
): boolean {
  const blockById = new Map<string, FabricBlock>();
  for (const b of Object.values(state.blocks)) {
    blockById.set(b.id, b);
  }
  const dstBlock = blockById.get(toId);
  if (dstBlock && (dstBlock.type === 'FF' || (dstBlock.type === 'LUT' && dstBlock.useFlipFlop))) {
    // Registered sequential element breaks combinational feedback loops
    return false;
  }

  // BFS from toId following existing combinational edges to see if fromId is reachable
  const adj = new Map<string, string[]>();
  for (const r of state.routes) {
    const target = blockById.get(r.to.blockId);
    if (target && (target.type === 'FF' || (target.type === 'LUT' && target.useFlipFlop))) {
      continue;
    }
    const list = adj.get(r.from.blockId) ?? [];
    list.push(r.to.blockId);
    adj.set(r.from.blockId, list);
  }

  const visited = new Set<string>();
  const stack = [toId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === fromId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const nxt of adj.get(curr) ?? []) {
      stack.push(nxt);
    }
  }
  return false;
}

export function validateRoute(
  state: FabricState,
  from: PinRef,
  to: PinRef,
): RouteValidationResult {
  if (from.pin !== 'out') {
    return { valid: false, reason: 'Connections must originate from an output pin.' };
  }
  if (to.pin !== 'inA' && to.pin !== 'inB') {
    return { valid: false, reason: 'Connections must terminate on an input pin (A or B).' };
  }
  if (from.blockId === to.blockId) {
    return { valid: false, reason: 'Self-loop detected: a block output cannot directly drive its own input.' };
  }

  const src = getBlockById(state, from.blockId);
  const dst = getBlockById(state, to.blockId);
  if (!src || src.type === 'EMPTY') {
    return { valid: false, reason: 'Source block is empty.' };
  }
  if (!dst || dst.type === 'EMPTY') {
    return { valid: false, reason: 'Target block is empty.' };
  }
  if (src.type === 'OUTPUT') {
    return { valid: false, reason: 'Output I/O pads cannot drive internal fabric signals.' };
  }
  if (dst.type === 'INPUT') {
    return { valid: false, reason: 'Input I/O pads cannot be driven by internal routing tracks.' };
  }
  if ((dst.type === 'INV' || dst.type === 'FF' || dst.type === 'OUTPUT') && to.pin === 'inB') {
    return {
      valid: false,
      reason: `${dst.type} blocks have a single data input (In A) only.`,
    };
  }

  const alreadyDriven = state.routes.some(
    (r) => r.to.blockId === to.blockId && r.to.pin === to.pin,
  );
  if (alreadyDriven) {
    return {
      valid: false,
      reason: `Multi-driver conflict: ${dst.label} (${to.pin}) is already connected. Remove the existing wire first.`,
    };
  }

  if (wouldCreateCombinationalCycle(state, from.blockId, to.blockId)) {
    return {
      valid: false,
      reason: 'Combinational feedback loop detected. Insert a Flip-Flop register to break the loop.',
    };
  }

  return { valid: true };
}

export function computeManhattanRoute(
  from: GridCoord,
  to: GridCoord,
): GridCoord[] {
  const path: GridCoord[] = [{ row: from.row, col: from.col }];
  let currRow = from.row;
  let currCol = from.col;

  const colStep = to.col >= currCol ? 1 : -1;
  while (currCol !== to.col) {
    currCol += colStep;
    path.push({ row: currRow, col: currCol });
  }

  const rowStep = to.row >= currRow ? 1 : -1;
  while (currRow !== to.row) {
    currRow += rowStep;
    path.push({ row: currRow, col: currCol });
  }

  return path;
}

export function addRouteToFabric(
  state: FabricState,
  from: PinRef,
  to: PinRef,
): { state: FabricState; validation: RouteValidationResult; route?: RouteConnection } {
  const validation = validateRoute(state, from, to);
  if (!validation.valid) {
    return { state, validation };
  }

  const src = getBlockById(state, from.blockId)!;
  const dst = getBlockById(state, to.blockId)!;
  const path = computeManhattanRoute(
    { row: src.row, col: src.col },
    { row: dst.row, col: dst.col },
  );

  const route: RouteConnection = {
    id: `RTE_${from.blockId}_${to.blockId}_${to.pin}`,
    from,
    to,
    path,
    signalValue: src.outputValue,
  };

  return {
    state: {
      ...state,
      routes: [...state.routes, route],
      preset: 'CUSTOM',
    },
    validation,
    route,
  };
}

export function removeRouteFromFabric(state: FabricState, routeId: string): FabricState {
  return {
    ...state,
    routes: state.routes.filter((r) => r.id !== routeId),
    preset: 'CUSTOM',
  };
}

export function getActiveRoutingMetrics(state: FabricState): {
  routeCount: number;
  switchMatricesUsed: number;
  trackSegments: number;
} {
  const switchSet = new Set<string>();
  let segments = 0;
  for (const r of state.routes) {
    segments += Math.max(1, r.path.length - 1);
    for (const pt of r.path) {
      switchSet.add(`${pt.row}_${pt.col}`);
    }
  }
  return {
    routeCount: state.routes.length,
    switchMatricesUsed: switchSet.size,
    trackSegments: segments,
  };
}
