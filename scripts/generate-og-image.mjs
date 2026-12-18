/**
 * Generates public/og-image.png (1200x630) without external image dependencies.
 * Hand-rolled PNG encoder + tiny bitmap font keeps the social card reproducible.
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIDTH = 1200;
const HEIGHT = 630;
const HERE = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(HERE, '../public/og-image.png');

const pixels = Buffer.alloc(HEIGHT * (1 + WIDTH * 4));

function setPixel(x, y, color, alpha = 255) {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
  const offset = y * (1 + WIDTH * 4) + 1 + x * 4;
  pixels[offset] = color[0];
  pixels[offset + 1] = color[1];
  pixels[offset + 2] = color[2];
  pixels[offset + 3] = alpha;
}

function fillRect(x, y, w, h, color, alpha = 255) {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) setPixel(px, py, color, alpha);
  }
}

function fillRoundRect(x, y, w, h, r, color, alpha = 255) {
  const radius = Math.min(r, w / 2, h / 2);
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      const dx = Math.max(x + radius - px, 0, px - (x + w - radius));
      const dy = Math.max(y + radius - py, 0, py - (y + h - radius));
      if (dx * dx + dy * dy <= radius * radius) setPixel(px, py, color, alpha);
    }
  }
}

function drawLine(x0, y0, x1, y1, color, thickness = 4) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const half = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    fillRect(
      Math.round(x0 + (x1 - x0) * t) - half,
      Math.round(y0 + (y1 - y0) * t) - half,
      thickness,
      thickness,
      color,
    );
  }
}

const FONT = {
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
};

function drawText(text, x, y, scale, color) {
  let cursor = x;
  for (const char of text) {
    const glyph = FONT[char];
    if (!glyph) {
      cursor += 6 * scale;
      continue;
    }
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '1') {
          fillRect(cursor + col * scale, y + row * scale, scale, scale, color);
        }
      }
    }
    cursor += 6 * scale;
  }
}

const NAVY = [38, 51, 74];
const DEEP = [23, 31, 48];
const CREAM = [255, 248, 237];
const MINT = [98, 181, 139];
const BLUE = [76, 154, 210];
const PINK = [232, 143, 170];
const YELLOW = [255, 229, 163];
const LAVENDER = [220, 213, 244];

// Background gradient.
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    const t = (x / WIDTH + y / HEIGHT) / 2;
    setPixel(x, y, [
      Math.round(NAVY[0] + (DEEP[0] - NAVY[0]) * t),
      Math.round(NAVY[1] + (DEEP[1] - NAVY[1]) * t),
      Math.round(NAVY[2] + (DEEP[2] - NAVY[2]) * t),
    ]);
  }
}

// Faint blueprint grid.
for (let x = 0; x < WIDTH; x += 40) {
  for (let y = 0; y < HEIGHT; y++) {
    if ((x + y) % 3 === 0) setPixel(x, y, CREAM, 12);
  }
}
for (let y = 0; y < HEIGHT; y += 40) {
  for (let x = 0; x < WIDTH; x++) {
    if ((x + y) % 3 === 0) setPixel(x, y, CREAM, 12);
  }
}

// Left-side headline and accent bar.
drawText('FPGA REWIRED', 78, 214, 10, CREAM);
fillRoundRect(78, 330, 132, 12, 6, MINT);
fillRoundRect(222, 330, 76, 12, 6, YELLOW);
const swatches = [MINT, BLUE, PINK, YELLOW, LAVENDER];
swatches.forEach((color, index) => {
  fillRoundRect(78 + index * 62, 380, 48, 48, 12, color);
});

// Chip package on the right.
const chipX = 740;
const chipY = 155;
const chipSize = 320;
const pinColor = YELLOW;
for (let i = 0; i < 5; i++) {
  const offset = 44 + i * 58;
  fillRoundRect(chipX + offset, chipY - 34, 22, 34, 6, pinColor);
  fillRoundRect(chipX + offset, chipY + chipSize, 22, 34, 6, pinColor);
  fillRoundRect(chipX - 34, chipY + offset, 34, 22, 6, pinColor);
  fillRoundRect(chipX + chipSize, chipY + offset, 34, 22, 6, pinColor);
}
fillRoundRect(chipX - 10, chipY - 10, chipSize + 20, chipSize + 20, 34, NAVY);
fillRoundRect(chipX, chipY, chipSize, chipSize, 28, LAVENDER);

// Inner logic tiles.
const tileColors = [MINT, BLUE, PINK, MINT, YELLOW, MINT, BLUE, MINT, PINK, MINT, BLUE, YELLOW, MINT, PINK, MINT, BLUE];
tileColors.forEach((color, index) => {
  const col = index % 4;
  const row = Math.floor(index / 4);
  fillRoundRect(chipX + 34 + col * 66, chipY + 34 + row * 66, 50, 50, 10, color);
});

// Lit routing paths across the fabric.
drawLine(chipX + 59, chipY + 59, chipX + 257, chipY + 59, NAVY, 6);
drawLine(chipX + 257, chipY + 59, chipX + 257, chipY + 257, NAVY, 6);
drawLine(chipX + 59, chipY + 191, chipX + 191, chipY + 191, NAVY, 6);
drawLine(chipX + 191, chipY + 125, chipX + 191, chipY + 257, NAVY, 6);
drawLine(chipX + 125, chipY + 257, chipX + 257, chipY + 257, NAVY, 6);
[CREAM, MINT, YELLOW, BLUE].forEach((color, index) => {
  drawLine(chipX + 59 + index * 66, chipY + 59, chipX + 59 + index * 66, chipY + 125, color, 5);
});

// CRC + PNG chunk assembly.
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([length, typeAndData, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(WIDTH, 0);
ihdr.writeUInt32BE(HEIGHT, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(pixels, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, png);
console.log(`Wrote ${OUTPUT} (${WIDTH}x${HEIGHT}, ${png.length} bytes)`);
