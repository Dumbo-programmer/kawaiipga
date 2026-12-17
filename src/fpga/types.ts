export type Bit = 0 | 1;

export type BlockType =
  | 'EMPTY'
  | 'INPUT'
  | 'OUTPUT'
  | 'LUT'
  | 'FF'
  | 'AND'
  | 'XOR'
  | 'INV';

export type PinId = 'inA' | 'inB' | 'out';

export interface PinRef {
  blockId: string;
  pin: PinId;
}

export interface GridCoord {
  row: number;
  col: number;
}

export interface FabricBlock {
  id: string;
  row: number;
  col: number;
  type: BlockType;
  label: string;
  /** 4-bit truth table indexed by (inA << 1) | inB: [00, 01, 10, 11] */
  lutBits: [Bit, Bit, Bit, Bit];
  useFlipFlop: boolean;
  ffState: Bit;
  inputValue: Bit;
  lastInputs: { a: Bit; b: Bit };
  outputValue: Bit;
  active: boolean;
}

export interface RouteConnection {
  id: string;
  from: PinRef;
  to: PinRef;
  path: GridCoord[];
  signalValue: Bit;
}

export type PresetName =
  | 'AND'
  | 'OR'
  | 'XOR'
  | 'NAND'
  | 'NOR'
  | 'HALF_ADDER'
  | 'FULL_ADDER'
  | 'TWO_BIT_ADDER'
  | 'CUSTOM';

export interface FabricState {
  gridSize: 8;
  blocks: Record<string, FabricBlock>;
  routes: RouteConnection[];
  preset: PresetName;
  clockCount: number;
}

export interface PropagationStep {
  order: number;
  routeId?: string;
  blockId: string;
  blockLabel: string;
  blockType: BlockType;
  operation: string;
  inA: Bit;
  inB: Bit;
  out: Bit;
  path: GridCoord[];
}

export interface EvaluationResult {
  nextState: FabricState;
  steps: PropagationStep[];
  hasCycle: boolean;
}

export interface FlipFlopSample {
  cycle: number;
  clk: Bit;
  d: Bit;
  rst: Bit;
  q: Bit;
  qBar: Bit;
  edgeTriggered: boolean;
}
