import type { FabricBlock, FabricState } from './types';

export type BitstreamCategory = 'HEADER' | 'IO_CONFIG' | 'LUT_MEMORY' | 'FF_MODE' | 'ROUTING_MUX';

export interface BitstreamField {
  id: string;
  category: BitstreamCategory;
  resourceId: string;
  resourceLabel: string;
  coordinate: string;
  startBit: number;
  endBit: number;
  bits: string;
  description: string;
}

export interface BitstreamResult {
  totalBits: number;
  bitString: string;
  fields: BitstreamField[];
  summary: {
    configuredLuts: number;
    activeRoutes: number;
    ioBlocks: number;
    flipFlops: number;
  };
}

function toBinary(num: number, width: number): string {
  return (num >>> 0).toString(2).padStart(width, '0').slice(-width);
}

function blockTypeToModeBits(block: FabricBlock): string {
  switch (block.type) {
    case 'LUT':
      return '001';
    case 'FF':
      return '010';
    case 'AND':
      return '011';
    case 'XOR':
      return '100';
    case 'INV':
      return '101';
    default:
      return '000';
  }
}

function effectiveLutBits(block: FabricBlock): string {
  if (block.type === 'LUT') return block.lutBits.join('');
  if (block.type === 'AND') return '0001';
  if (block.type === 'XOR') return '0110';
  if (block.type === 'INV') return '1100';
  return '0000';
}

export function serializeFabricToBitstream(state: FabricState): BitstreamResult {
  const fields: BitstreamField[] = [];
  let cursor = 0;

  const pushField = (
    category: BitstreamCategory,
    resourceId: string,
    resourceLabel: string,
    coordinate: string,
    bits: string,
    description: string,
  ) => {
    const startBit = cursor;
    const endBit = cursor + bits.length - 1;
    cursor += bits.length;
    fields.push({
      id: `BIT_${startBit}_${endBit}_${resourceId}`,
      category,
      resourceId,
      resourceLabel,
      coordinate,
      startBit,
      endBit,
      bits,
      description,
    });
  };

  // Conceptual Sync Header
  pushField(
    'HEADER',
    'SYNC_FRAME',
    'Educational Frame Header',
    'GLOBAL',
    '1010110011110000',
    'Conceptual frame sync word (16 bits) + fabric dimensions (8×8).',
  );

  const activeBlocks = Object.values(state.blocks)
    .filter((b) => b.type !== 'EMPTY')
    .sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

  let configuredLuts = 0;
  let ioBlocks = 0;
  let flipFlops = 0;

  for (const b of activeBlocks) {
    const coord = `R${b.row}C${b.col}`;
    if (b.type === 'INPUT' || b.type === 'OUTPUT') {
      ioBlocks++;
      const dirBit = b.type === 'INPUT' ? '0' : '1';
      const initBit = b.type === 'INPUT' ? String(b.inputValue) : '0';
      const coordBits = `${toBinary(b.row, 3)}${toBinary(b.col, 3)}`;
      pushField(
        'IO_CONFIG',
        b.id,
        b.label,
        coord,
        `${coordBits}${dirBit}${initBit}`,
        `I/O Pad ${b.label} at ${coord}: Direction=${b.type}, Init=${initBit}`,
      );
    } else {
      const lutMemory = effectiveLutBits(b);
      const modeBits = blockTypeToModeBits(b);
      const ffBit = b.type === 'FF' || b.useFlipFlop ? '1' : '0';
      if (b.type === 'FF' || b.useFlipFlop) flipFlops++;
      if (b.type === 'LUT' || b.type === 'AND' || b.type === 'XOR' || b.type === 'INV') {
        configuredLuts++;
      }

      pushField(
        'LUT_MEMORY',
        b.id,
        `${b.label} LUT`,
        coord,
        `${toBinary(b.row, 3)}${toBinary(b.col, 3)}${modeBits}${lutMemory}`,
        `CLB ${b.label} (${b.type}) at ${coord}: Mode=${modeBits}, 4-bit SRAM LUT=${lutMemory}`,
      );

      pushField(
        'FF_MODE',
        b.id,
        `${b.label} Register`,
        coord,
        `${ffBit}${b.ffState}`,
        `Register bypass/enable mux for ${b.label}: FF_EN=${ffBit}, InitQ=${b.ffState}`,
      );
    }
  }

  const blockById = new Map(Object.values(state.blocks).map((b) => [b.id, b]));
  for (const r of state.routes) {
    const src = blockById.get(r.from.blockId);
    const dst = blockById.get(r.to.blockId);
    if (!src || !dst) continue;
    const pinBit = r.to.pin === 'inA' ? '0' : '1';
    const lenBits = toBinary(Math.min(15, r.path.length), 4);
    const routeBits = `${toBinary(src.row, 3)}${toBinary(src.col, 3)}${toBinary(dst.row, 3)}${toBinary(dst.col, 3)}${pinBit}${lenBits}`;
    pushField(
      'ROUTING_MUX',
      r.id,
      `${src.label} → ${dst.label}`,
      `R${src.row}C${src.col}→R${dst.row}C${dst.col}`,
      routeBits,
      `Switch Matrix Route (${r.path.length} hops): ${src.label}.out → ${dst.label}.${r.to.pin}`,
    );
  }

  const bitString = fields.map((f) => f.bits).join('');
  return {
    totalBits: bitString.length,
    bitString,
    fields,
    summary: {
      configuredLuts,
      activeRoutes: state.routes.length,
      ioBlocks,
      flipFlops,
    },
  };
}
