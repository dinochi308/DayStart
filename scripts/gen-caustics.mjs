/**
 * Generates a tileable transparent-background caustic ridge texture:
 *   src/assets/caustics-white.png  (pure white ridge core + soft halo, screen blend)
 *
 * The pattern is built from two periodic (toroidally wrapped) domain-warped
 * Voronoi edge fields, so it tiles seamlessly in both axes. No dark lines,
 * no base color: RGB is constant, only the alpha channel carries the filaments.
 *
 * Usage: node scripts/gen-caustics.mjs
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SIZE = 384;
const TAU = Math.PI * 2;

function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Deterministic hash in [0, 1)
function hash2(ix, iy, seed) {
  const h = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

// Periodic domain warp so filaments curve organically while staying tileable.
function warp(u, v) {
  const wx =
    u +
    0.07 * Math.sin(TAU * (v * 2 + 0.13)) +
    0.045 * Math.sin(TAU * (u - v * 3 + 0.41)) +
    0.025 * Math.sin(TAU * (u * 2 + v * 2 + 0.77));
  const wy =
    v +
    0.07 * Math.sin(TAU * (u * 2 + 0.57)) +
    0.045 * Math.sin(TAU * (v * 2 + u * 2 + 0.23)) +
    0.025 * Math.sin(TAU * (v - u * 3 + 0.89));
  return [wx, wy];
}

// Toroidal Voronoi F2 - F1 (small near cell boundaries → filaments).
function edgeField(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let f1 = 9;
  let f2 = 9;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const wx = ((cx % cells) + cells) % cells;
      const wy = ((cy % cells) + cells) % cells;
      const px = cx + 0.15 + 0.7 * hash2(wx, wy, seed);
      const py = cy + 0.15 + 0.7 * hash2(wx, wy, seed + 7.3);
      const d = Math.hypot(x - px, y - py);
      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return f2 - f1;
}

function buildAlpha() {
  const alpha = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const v = y / SIZE;
      const [wu, wv] = warp(u, v);
      const e1 = edgeField(wu, wv, 4, 1.7);
      const e2 = edgeField(wu * 1.0 + 0.37, wv + 0.61, 8, 5.1);
      // Thin bright ridge core + wide soft glow on both sides.
      const core = Math.exp(-Math.pow(e1 / 0.02, 2));
      const halo = Math.exp(-Math.pow(e1 / 0.085, 2));
      const line2 = Math.exp(-Math.pow(e2 / 0.06, 2));
      const a = core * 0.8 + halo * 0.42 + line2 * 0.08 + core * halo * 0.15;
      alpha[y * SIZE + x] = Math.min(1, a);
    }
  }
  return alpha;
}

function buildRgba(alpha, [r, g, b], alphaScale) {
  const out = Buffer.alloc(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = Math.round(Math.round(Math.min(1, alpha[i] * alphaScale) * 20) / 20 * 255);
  }
  return out;
}

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../src/assets');
mkdirSync(outDir, { recursive: true });

const alpha = buildAlpha();
const white = encodePng(SIZE, SIZE, buildRgba(alpha, [255, 255, 255], 1));
writeFileSync(resolve(outDir, 'caustics-white.png'), white);
console.log(`caustics-white.png ${(white.length / 1024).toFixed(1)} KB`);
