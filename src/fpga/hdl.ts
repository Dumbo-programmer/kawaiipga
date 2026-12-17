import { coordKey, evaluateFabric, formatBlockId, LUT_PRESETS } from './logic';
import { createEmptyFabric } from './presets';
import { computeManhattanRoute, getActiveRoutingMetrics } from './router';
import type { Bit, FabricState, RouteConnection } from './types';

export type AstNode =
  | { kind: 'VAR'; name: string }
  | { kind: 'CONST'; value: Bit }
  | { kind: 'NOT'; operand: AstNode }
  | { kind: 'BINOP'; op: '&' | '|' | '^'; left: AstNode; right: AstNode };

export interface ParsedAssignment {
  target: string;
  sequential: boolean;
  expr: AstNode;
}

export interface SynthesisReport {
  moduleName: string;
  inputs: string[];
  outputs: string[];
  logicElements: number;
  lutCount: number;
  flipFlopCount: number;
  routingResources: number;
  ioCount: number;
}

export interface SynthesisPipelineStage {
  stage: 'HDL' | 'LOGIC_AST' | 'LUT_MAPPING' | 'PLACEMENT' | 'ROUTING' | 'CONFIGURATION';
  title: string;
  detail: string;
}

export type HdlSynthesisResult =
  | {
      ok: true;
      fabric: FabricState;
      report: SynthesisReport;
      stages: SynthesisPipelineStage[];
      assignments: ParsedAssignment[];
    }
  | {
      ok: false;
      error: string;
      hint: string;
    };

type Token =
  | { type: 'IDENT'; value: string }
  | { type: 'NUM'; value: Bit }
  | { type: 'OP'; value: '&' | '|' | '^' | '~' }
  | { type: 'LPAREN' }
  | { type: 'RPAREN' };

function tokenizeExpr(expr: string): Token[] | { error: string } {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '&' || ch === '|' || ch === '^' || ch === '~') {
      // Reject multi-char logical && or || in this bitwise LUT subset
      if ((ch === '&' || ch === '|') && expr[i + 1] === ch) {
        return { error: `Logical operator '${ch}${ch}' is not supported; use bitwise '${ch}' on single-bit wires.` };
      }
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'LPAREN' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN' });
      i++;
      continue;
    }
    if (ch === '0' || ch === '1') {
      // Support 1'b0 / 1'b1 or plain 0/1
      if (expr.slice(i, i + 4) === "1'b0") {
        tokens.push({ type: 'NUM', value: 0 });
        i += 4;
        continue;
      }
      if (expr.slice(i, i + 4) === "1'b1") {
        tokens.push({ type: 'NUM', value: 1 });
        i += 4;
        continue;
      }
      tokens.push({ type: 'NUM', value: ch === '1' ? 1 : 0 });
      i++;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = ch;
      i++;
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i];
        i++;
      }
      tokens.push({ type: 'IDENT', value: ident });
      continue;
    }
    return { error: `Unsupported token '${ch}' in expression '${expr}'.` };
  }
  return tokens;
}

class ExprParser {
  private pos = 0;
  private tokens: Token[];
  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  parseOr(): AstNode {
    let left = this.parseXor();
    while (this.peek()?.type === 'OP' && (this.peek() as { type: 'OP'; value: string }).value === '|') {
      this.pos++;
      const right = this.parseXor();
      left = { kind: 'BINOP', op: '|', left, right };
    }
    return left;
  }

  parseXor(): AstNode {
    let left = this.parseAnd();
    while (this.peek()?.type === 'OP' && (this.peek() as { type: 'OP'; value: string }).value === '^') {
      this.pos++;
      const right = this.parseAnd();
      left = { kind: 'BINOP', op: '^', left, right };
    }
    return left;
  }

  parseAnd(): AstNode {
    let left = this.parseUnary();
    while (this.peek()?.type === 'OP' && (this.peek() as { type: 'OP'; value: string }).value === '&') {
      this.pos++;
      const right = this.parseUnary();
      left = { kind: 'BINOP', op: '&', left, right };
    }
    return left;
  }

  parseUnary(): AstNode {
    const tok = this.peek();
    if (tok?.type === 'OP' && tok.value === '~') {
      this.pos++;
      return { kind: 'NOT', operand: this.parseUnary() };
    }
    if (tok?.type === 'LPAREN') {
      this.pos++;
      const inner = this.parseOr();
      if (this.peek()?.type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis ) in expression.');
      }
      this.pos++;
      return inner;
    }
    if (tok?.type === 'IDENT') {
      this.pos++;
      return { kind: 'VAR', name: tok.value };
    }
    if (tok?.type === 'NUM') {
      this.pos++;
      return { kind: 'CONST', value: tok.value };
    }
    throw new Error('Unexpected end of expression or invalid syntax.');
  }

  parseAll(): AstNode {
    const node = this.parseOr();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected trailing tokens in expression.');
    }
    return node;
  }
}

export function formatAstSummary(node: AstNode): string {
  switch (node.kind) {
    case 'VAR':
      return node.name;
    case 'CONST':
      return String(node.value);
    case 'NOT':
      return `NOT(${formatAstSummary(node.operand)})`;
    case 'BINOP': {
      const opName = node.op === '&' ? 'AND' : node.op === '|' ? 'OR' : 'XOR';
      return `${opName}(${formatAstSummary(node.left)}, ${formatAstSummary(node.right)})`;
    }
  }
}

export function synthesizeVerilog(source: string): HdlSynthesisResult {
  // Strip single-line and block comments
  const cleaned = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .trim();

  if (!cleaned) {
    return {
      ok: false,
      error: 'Verilog editor is empty.',
      hint: 'Define a module with input wire, output wire, and assign statements.',
    };
  }

  const unsupportedKeywords = ['for', 'while', 'generate', 'case', 'function', 'task', 'initial', 'parameter'];
  for (const kw of unsupportedKeywords) {
    const regex = new RegExp(`\\b${kw}\\b`);
    if (regex.test(cleaned)) {
      return {
        ok: false,
        error: `Unsupported Verilog construct '${kw}'.`,
        hint: 'This educational synthesizer supports single-bit combinational `assign` expressions (&, |, ^, ~) and simple `always @(posedge clk)` D-FF assignments.',
      };
    }
  }

  // Reject multi-bit vector buses like [3:0]
  if (/\[\s*\d+\s*:\s*\d+\s*\]/.test(cleaned)) {
    return {
      ok: false,
      error: 'Multi-bit vector buses [msb:lsb] are outside the supported educational subset.',
      hint: 'Declare individual 1-bit scalar wires such as `input wire a, input wire b`.',
    };
  }

  const modMatch = cleaned.match(/module\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([\s\S]*?)\)\s*;([\s\S]*?)endmodule/);
  if (!modMatch) {
    return {
      ok: false,
      error: 'Could not parse module declaration.',
      hint: 'Expected `module name(input wire a, ..., output wire y); ... endmodule`.',
    };
  }

  const moduleName = modMatch[1];
  const portListText = modMatch[2];
  const bodyText = modMatch[3];

  const inputs: string[] = [];
  const outputs: string[] = [];
  let hasClockPort = false;

  const portDecls = portListText.split(',').map((s) => s.trim()).filter(Boolean);
  for (const decl of portDecls) {
    const inMatch = decl.match(/^input\s+(?:wire\s+|reg\s+)?([a-zA-Z_][a-zA-Z0-9_]*)$/);
    const outMatch = decl.match(/^output\s+(?:wire\s+|reg\s+)?([a-zA-Z_][a-zA-Z0-9_]*)$/);
    if (inMatch) {
      if (inMatch[1] === 'clk') {
        hasClockPort = true;
      } else {
        inputs.push(inMatch[1]);
      }
    } else if (outMatch) {
      outputs.push(outMatch[1]);
    } else {
      return {
        ok: false,
        error: `Unsupported port declaration '${decl}'.`,
        hint: 'Use ANSI-style ports: `input wire a` and `output wire y` (or `output reg q`).',
      };
    }
  }

  if (inputs.length === 0 || inputs.length > 4) {
    return {
      ok: false,
      error: `Supported input count is 1–4 scalar signals (found ${inputs.length}).`,
      hint: 'Keep inputs between 1 and 4 signals so they fit cleanly on the 8×8 educational fabric.',
    };
  }
  if (outputs.length === 0 || outputs.length > 4) {
    return {
      ok: false,
      error: `Supported output count is 1–4 scalar signals (found ${outputs.length}).`,
      hint: 'Declare 1 to 4 scalar outputs.',
    };
  }

  // Parse assign statements and optional always @(posedge clk)
  const assignments: ParsedAssignment[] = [];
  const wireExprs = new Map<string, AstNode>();

  const statements = bodyText
    .replace(/always\s*@\s*\(\s*posedge\s+clk\s*\)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*<=\s*([^;]+);/g, (_, target, expr) => {
      assignments.push({ target: target.trim(), sequential: true, expr: { kind: 'CONST', value: 0 } });
      // Store temporarily using a marker
      return `__SEQ__${target.trim()}__=${expr.trim()};`;
    })
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  // Re-clear assignments and parse in order
  assignments.length = 0;

  for (const stmt of statements) {
    const seqMatch = stmt.match(/^__SEQ__([a-zA-Z_][a-zA-Z0-9_]*)__=(.+)$/);
    if (seqMatch) {
      if (!hasClockPort) {
        return {
          ok: false,
          error: 'Sequential `always @(posedge clk)` requires an `input wire clk` port.',
          hint: 'Add `input wire clk` to the module port list.',
        };
      }
      const target = seqMatch[1];
      const tokRes = tokenizeExpr(seqMatch[2]);
      if ('error' in tokRes) return { ok: false, error: tokRes.error, hint: 'Use &, |, ^, ~ operators.' };
      try {
        const expr = new ExprParser(tokRes).parseAll();
        assignments.push({ target, sequential: true, expr });
      } catch (e) {
        return { ok: false, error: (e as Error).message, hint: 'Check expression parentheses and operators.' };
      }
      continue;
    }

    const wireMatch = stmt.match(/^wire\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    if (wireMatch) {
      const tokRes = tokenizeExpr(wireMatch[2]);
      if ('error' in tokRes) return { ok: false, error: tokRes.error, hint: 'Use &, |, ^, ~ operators.' };
      try {
        wireExprs.set(wireMatch[1], new ExprParser(tokRes).parseAll());
      } catch (e) {
        return { ok: false, error: (e as Error).message, hint: 'Check wire expression syntax.' };
      }
      continue;
    }

    if (/^wire\s+[a-zA-Z_][a-zA-Z0-9_]*$/.test(stmt)) {
      continue;
    }

    const assignMatch = stmt.match(/^assign\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const target = assignMatch[1];
      const tokRes = tokenizeExpr(assignMatch[2]);
      if ('error' in tokRes) return { ok: false, error: tokRes.error, hint: 'Use &, |, ^, ~ operators.' };
      try {
        const expr = new ExprParser(tokRes).parseAll();
        if (outputs.includes(target)) {
          assignments.push({ target, sequential: false, expr });
        } else {
          wireExprs.set(target, expr);
        }
      } catch (e) {
        return { ok: false, error: (e as Error).message, hint: 'Check assign expression syntax.' };
      }
      continue;
    }

    return {
      ok: false,
      error: `Unsupported statement: '${stmt}'.`,
      hint: 'Only `assign out = expr;`, `wire w = expr;`, and `always @(posedge clk) q <= expr;` are supported.',
    };
  }

  if (assignments.length === 0) {
    return {
      ok: false,
      error: 'No output assignments found.',
      hint: 'Assign at least one declared output using `assign y = ...;`.',
    };
  }

  // Inline intermediate wire expressions and validate all referenced variables
  const validInputs = new Set(inputs);
  const inlineWires = (node: AstNode): AstNode => {
    if (node.kind === 'VAR') {
      if (wireExprs.has(node.name)) return inlineWires(wireExprs.get(node.name)!);
      if (!validInputs.has(node.name)) {
        throw new Error(`Undeclared signal '${node.name}' referenced in expression.`);
      }
      return node;
    }
    if (node.kind === 'NOT') return { kind: 'NOT', operand: inlineWires(node.operand) };
    if (node.kind === 'BINOP') {
      return { kind: 'BINOP', op: node.op, left: inlineWires(node.left), right: inlineWires(node.right) };
    }
    return node;
  };

  const resolvedAssignments: ParsedAssignment[] = [];
  try {
    for (const a of assignments) {
      resolvedAssignments.push({ ...a, expr: inlineWires(a.expr) });
    }
  } catch (e) {
    return {
      ok: false,
      error: (e as Error).message,
      hint: 'Ensure all signals in expressions are declared as module inputs or wires.',
    };
  }

  // Place & Route onto 8x8 FPGA Fabric
  const fabric = createEmptyFabric('CUSTOM');
  const inputBlockIds = new Map<string, string>();
  const rowStepIn = Math.max(1, Math.floor(6 / Math.max(1, inputs.length)));

  inputs.forEach((name, idx) => {
    const row = Math.min(7, 1 + idx * rowStepIn);
    const col = 0;
    const id = formatBlockId(row, col, 'INPUT');
    fabric.blocks[coordKey(row, col)] = {
      id,
      row,
      col,
      type: 'INPUT',
      label: `IN_${name.toUpperCase()}`,
      lutBits: [0, 0, 0, 0],
      useFlipFlop: false,
      ffState: 0,
      inputValue: idx === 0 ? 1 : 0,
      lastInputs: { a: 0, b: 0 },
      outputValue: idx === 0 ? 1 : 0,
      active: true,
    };
    inputBlockIds.set(name, id);
  });

  let nextPlaceCol = 2;
  let nextPlaceRow = 1;
  let lutCount = 0;
  let flipFlopCount = 0;

  const allocCell = (preferredCol: number): { row: number; col: number } => {
    for (let c = Math.min(6, preferredCol); c <= 6; c++) {
      for (let r = 0; r < 8; r++) {
        if (fabric.blocks[coordKey(r, c)].type === 'EMPTY') {
          return { row: r, col: c };
        }
      }
    }
    const fallback = { row: nextPlaceRow % 8, col: Math.min(6, nextPlaceCol) };
    nextPlaceRow++;
    return fallback;
  };

  const addRoute = (fromId: string, toId: string, pin: 'inA' | 'inB') => {
    const src = Object.values(fabric.blocks).find((b) => b.id === fromId);
    const dst = Object.values(fabric.blocks).find((b) => b.id === toId);
    if (!src || !dst) return;
    const route: RouteConnection = {
      id: `RTE_${fromId}_${toId}_${pin}`,
      from: { blockId: fromId, pin: 'out' },
      to: { blockId: toId, pin },
      path: computeManhattanRoute({ row: src.row, col: src.col }, { row: dst.row, col: dst.col }),
      signalValue: 0,
    };
    fabric.routes.push(route);
  };

  const emitNode = (node: AstNode, depth: number, registerOut = false): string => {
    if (node.kind === 'VAR') {
      if (!registerOut) {
        return inputBlockIds.get(node.name)!;
      }
      const srcId = inputBlockIds.get(node.name)!;
      const { row, col } = allocCell(2 + depth);
      const id = formatBlockId(row, col, 'FF');
      fabric.blocks[coordKey(row, col)] = {
        id,
        row,
        col,
        type: 'FF',
        label: `DFF_${node.name.toUpperCase()}`,
        lutBits: [0, 0, 1, 1],
        useFlipFlop: true,
        ffState: 0,
        inputValue: 0,
        lastInputs: { a: 0, b: 0 },
        outputValue: 0,
        active: true,
      };
      flipFlopCount++;
      addRoute(srcId, id, 'inA');
      return id;
    }
    if (node.kind === 'CONST') {
      const { row, col } = allocCell(2 + depth);
      const id = formatBlockId(row, col, 'LUT');
      const bits: [Bit, Bit, Bit, Bit] = node.value === 1 ? [1, 1, 1, 1] : [0, 0, 0, 0];
      fabric.blocks[coordKey(row, col)] = {
        id,
        row,
        col,
        type: 'LUT',
        label: `CONST_${node.value}`,
        lutBits: bits,
        useFlipFlop: registerOut,
        ffState: 0,
        inputValue: 0,
        lastInputs: { a: 0, b: 0 },
        outputValue: node.value,
        active: true,
      };
      lutCount++;
      if (registerOut) flipFlopCount++;
      return id;
    }
    if (node.kind === 'NOT') {
      // Fold single-var inversion into a LUT_INV
      const childId = emitNode(node.operand, depth, false);
      const { row, col } = allocCell(2 + depth);
      const id = formatBlockId(row, col, 'LUT');
      fabric.blocks[coordKey(row, col)] = {
        id,
        row,
        col,
        type: 'LUT',
        label: 'LUT_INV',
        lutBits: LUT_PRESETS.INV_A,
        useFlipFlop: registerOut,
        ffState: 0,
        inputValue: 0,
        lastInputs: { a: 0, b: 0 },
        outputValue: 0,
        active: true,
      };
      lutCount++;
      if (registerOut) flipFlopCount++;
      addRoute(childId, id, 'inA');
      return id;
    }

    const leftId = emitNode(node.left, depth, false);
    const rightId = emitNode(node.right, depth, false);
    const { row, col } = allocCell(3 + depth);
    const opName = node.op === '&' ? 'AND' : node.op === '|' ? 'OR' : 'XOR';
    const id = formatBlockId(row, col, 'LUT');
    fabric.blocks[coordKey(row, col)] = {
      id,
      row,
      col,
      type: 'LUT',
      label: `LUT_${opName}`,
      lutBits: LUT_PRESETS[opName],
      useFlipFlop: registerOut,
      ffState: 0,
      inputValue: 0,
      lastInputs: { a: 0, b: 0 },
      outputValue: 0,
      active: true,
    };
    lutCount++;
    if (registerOut) flipFlopCount++;
    addRoute(leftId, id, 'inA');
    addRoute(rightId, id, 'inB');
    return id;
  };

  resolvedAssignments.forEach((assign, idx) => {
    const outRow = Math.min(7, 1 + idx * Math.max(1, Math.floor(6 / Math.max(1, resolvedAssignments.length))));
    const outCol = 7;
    const drivenId = emitNode(assign.expr, idx, assign.sequential);
    const outId = formatBlockId(outRow, outCol, 'OUTPUT');
    fabric.blocks[coordKey(outRow, outCol)] = {
      id: outId,
      row: outRow,
      col: outCol,
      type: 'OUTPUT',
      label: `OUT_${assign.target.toUpperCase()}`,
      lutBits: [0, 0, 0, 0],
      useFlipFlop: false,
      ffState: 0,
      inputValue: 0,
      lastInputs: { a: 0, b: 0 },
      outputValue: 0,
      active: true,
    };
    addRoute(drivenId, outId, 'inA');
  });

  const evaluated = evaluateFabric(fabric).nextState;
  const routingMetrics = getActiveRoutingMetrics(evaluated);

  const stages: SynthesisPipelineStage[] = [
    {
      stage: 'HDL',
      title: '1. Verilog Subset Parsed',
      detail: `Module \`${moduleName}\` (${inputs.length} inputs, ${outputs.length} outputs, ${resolvedAssignments.length} assignments)`,
    },
    {
      stage: 'LOGIC_AST',
      title: '2. Logic Representation',
      detail: resolvedAssignments.map((a) => `${a.target} = ${formatAstSummary(a.expr)}`).join(' · '),
    },
    {
      stage: 'LUT_MAPPING',
      title: '3. Technology Mapping (LUT2)',
      detail: `Mapped to ${lutCount} 2-input LUT${lutCount === 1 ? '' : 's'} and ${flipFlopCount} D-Flip-Flop${flipFlopCount === 1 ? '' : 's'}.`,
    },
    {
      stage: 'PLACEMENT',
      title: '4. Fabric Placement (8×8)',
      detail: `Placed ${inputs.length + outputs.length} I/O pads on columns C0/C7 and ${lutCount + flipFlopCount} logic elements across C2–C6.`,
    },
    {
      stage: 'ROUTING',
      title: '5. Switch-Matrix Routing',
      detail: `Routed ${routingMetrics.routeCount} nets across ${routingMetrics.trackSegments} interconnect track segments.`,
    },
    {
      stage: 'CONFIGURATION',
      title: '6. Fabric Configuration Applied',
      detail: 'Shared FPGA simulator state updated. Explore the synthesized circuit in the Fabric Workspace.',
    },
  ];

  return {
    ok: true,
    fabric: evaluated,
    report: {
      moduleName,
      inputs,
      outputs,
      logicElements: lutCount + flipFlopCount,
      lutCount,
      flipFlopCount,
      routingResources: routingMetrics.routeCount,
      ioCount: inputs.length + outputs.length,
    },
    stages,
    assignments: resolvedAssignments,
  };
}

export const HDL_EXAMPLES: { id: string; name: string; code: string }[] = [
  {
    id: 'xor',
    name: 'XOR Gate (Default)',
    code: `module logic_example(
    input wire a,
    input wire b,
    output wire y
);
    assign y = a ^ b;
endmodule`,
  },
  {
    id: 'half_adder',
    name: 'Half Adder',
    code: `module half_adder(
    input wire a,
    input wire b,
    output wire sum,
    output wire carry
);
    assign sum = a ^ b;
    assign carry = a & b;
endmodule`,
  },
  {
    id: 'mux_expr',
    name: '(A & B) ^ C',
    code: `module logic_chain(
    input wire a,
    input wire b,
    input wire c,
    output wire y
);
    assign y = (a & b) ^ c;
endmodule`,
  },
  {
    id: 'registered',
    name: 'Registered AND',
    code: `module reg_and(
    input wire clk,
    input wire a,
    input wire b,
    output reg q
);
    always @(posedge clk) q <= a & b;
endmodule`,
  },
];
