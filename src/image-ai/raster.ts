// AI images: the pixels of a PNG. Reads the picture the image model made,
// resamples it to the exact size asked for (a print size is often more pixels
// than the model makes), and writes it back with its print resolution (dpi)
// recorded in the file. No image library: PNG is zlib and a few filters.
import { promisify } from "node:util";
import * as zlib from "node:zlib";

import { ImageAiError } from "./openai.js";

const deflate = promisify(zlib.deflate);

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const INCHES_PER_METRE = 39.3701;

// 8 bits a channel, RGB or RGBA, rows top to bottom.
export type Raster = {
  width: number;
  height: number;
  channels: 3 | 4;
  data: Uint8Array | Uint8ClampedArray;
};

function unreadable(why: string): ImageAiError {
  return new ImageAiError(`The picture OpenAI made could not be read (${why}).`, 502);
}

type Chunk = { type: string; data: Buffer };

function readChunks(bytes: Buffer): Chunk[] {
  if (bytes.length < 8 || !bytes.subarray(0, 8).equals(SIGNATURE)) throw unreadable("it is not a PNG");
  const chunks: Chunk[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    if (offset + 12 + length > bytes.length) throw unreadable("it is cut short");
    chunks.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) });
    offset += 12 + length;
    if (type === "IEND") break;
  }
  if (chunks[0]?.type !== "IHDR" || chunks[0].data.length < 13) throw unreadable("it has no header");
  return chunks;
}

let crcTable: Uint32Array | null = null;

function crc32(bytes: Buffer): number {
  const native = (zlib as { crc32?: (data: Buffer) => number }).crc32;
  if (typeof native === "function") return native(bytes);
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function writeChunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "latin1");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}

function dpiChunk(dpi: number): Buffer {
  const data = Buffer.alloc(9);
  const perMetre = Math.round(dpi * INCHES_PER_METRE);
  data.writeUInt32BE(perMetre, 0);
  data.writeUInt32BE(perMetre, 4);
  data[8] = 1; // the unit is the metre
  return writeChunk("pHYs", data);
}

export function pngSize(bytes: Buffer): { width: number; height: number } {
  const header = readChunks(bytes)[0].data;
  return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) };
}

// A JPEG's size, read from its headers without decoding it. A phone photo is
// often stored on its side with a note saying which way up it goes (the EXIF
// orientation); the size given is the one it has the right way up.
function jpegSize(bytes: Buffer): { width: number; height: number } | null {
  let sideways = false;
  let offset = 2;
  while (offset + 9 < bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    const length = bytes.readUInt16BE(offset + 2);
    if (marker === 0xe1 && bytes.toString("latin1", offset + 4, offset + 10) === "Exif\0\0") {
      const tiff = offset + 10;
      const little = bytes.toString("latin1", tiff, tiff + 2) === "II";
      const u16 = (at: number) => (at + 2 <= bytes.length ? (little ? bytes.readUInt16LE(at) : bytes.readUInt16BE(at)) : 0);
      const u32 = (at: number) => (at + 4 <= bytes.length ? (little ? bytes.readUInt32LE(at) : bytes.readUInt32BE(at)) : 0);
      const directory = tiff + u32(tiff + 4);
      const entries = u16(directory);
      for (let entry = 0; entry < entries; entry += 1) {
        const at = directory + 2 + entry * 12;
        if (u16(at) === 0x0112) sideways = u16(at + 8) >= 5 && u16(at + 8) <= 8;
      }
    }
    // The frame header: every SOF marker but the three that are not frames.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = bytes.readUInt16BE(offset + 5);
      const width = bytes.readUInt16BE(offset + 7);
      if (!width || !height) return null;
      return sideways ? { width: height, height: width } : { width, height };
    }
    offset += 2 + length;
  }
  return null;
}

// The size of an uploaded JPEG or PNG photo, or null when it cannot be read.
export function photoSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) return jpegSize(bytes);
  try {
    return pngSize(bytes);
  } catch {
    return null;
  }
}

// The resolution recorded in the file, or null when it records none.
export function pngDpi(bytes: Buffer): number | null {
  const chunk = readChunks(bytes).find((entry) => entry.type === "pHYs");
  if (!chunk || chunk.data.length < 9 || chunk.data[8] !== 1) return null;
  return Math.round(chunk.data.readUInt32BE(0) / INCHES_PER_METRE);
}

// The same PNG with its resolution set: the pixels are not touched.
export function stampPngDpi(bytes: Buffer, dpi: number): Buffer {
  const chunks = readChunks(bytes).filter((chunk) => chunk.type !== "pHYs");
  const parts: Buffer[] = [SIGNATURE];
  for (const chunk of chunks) {
    parts.push(writeChunk(chunk.type, chunk.data));
    if (chunk.type === "IHDR") parts.push(dpiChunk(dpi));
  }
  return Buffer.concat(parts);
}

const SAMPLES_BY_COLOUR_TYPE: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function decodePng(bytes: Buffer): Raster {
  const chunks = readChunks(bytes);
  const header = chunks[0].data;
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const bitDepth = header[8];
  const colourType = header[9];
  const samples = SAMPLES_BY_COLOUR_TYPE[colourType];
  if (!width || !height || !samples) throw unreadable("its header is not valid");
  if (header[12] !== 0) throw unreadable("it is interlaced");
  if (bitDepth !== 8 && !(bitDepth === 16 && colourType !== 3)) throw unreadable(`${bitDepth}-bit colour is not supported`);

  const sampleBytes = bitDepth / 8;
  const bpp = samples * sampleBytes;
  const stride = width * bpp;
  let raw: Buffer;
  try {
    raw = zlib.inflateSync(Buffer.concat(chunks.filter((chunk) => chunk.type === "IDAT").map((chunk) => chunk.data)));
  } catch {
    throw unreadable("its data is damaged");
  }
  if (raw.length < height * (stride + 1)) throw unreadable("its data is cut short");

  // Undo the row filters, in place over `pixels`.
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const from = y * (stride + 1) + 1;
    const row = y * stride;
    const up = row - stride;
    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? pixels[row + i - bpp] : 0;
      const above = y > 0 ? pixels[up + i] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = above;
      else if (filter === 3) predicted = (left + above) >> 1;
      else if (filter === 4) {
        const corner = y > 0 && i >= bpp ? pixels[up + i - bpp] : 0;
        const p = left + above - corner;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - above);
        const pc = Math.abs(p - corner);
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? above : corner;
      } else if (filter !== 0) throw unreadable("its data is damaged");
      pixels[row + i] = (raw[from + i] + predicted) & 0xff;
    }
  }

  const palette = chunks.find((chunk) => chunk.type === "PLTE")?.data;
  const paletteAlpha = chunks.find((chunk) => chunk.type === "tRNS")?.data;
  if (colourType === 3 && !palette) throw unreadable("its palette is missing");
  const hasAlpha = colourType === 4 || colourType === 6 || (colourType === 3 && Boolean(paletteAlpha));
  const channels = hasAlpha ? 4 : 3;
  const data = new Uint8Array(width * height * channels);
  let opaque = true;
  for (let pixel = 0, from = 0, to = 0; pixel < width * height; pixel += 1, from += bpp, to += channels) {
    let alpha = 255;
    if (colourType === 3) {
      const entry = pixels[from];
      data[to] = palette![entry * 3] ?? 0;
      data[to + 1] = palette![entry * 3 + 1] ?? 0;
      data[to + 2] = palette![entry * 3 + 2] ?? 0;
      if (paletteAlpha) alpha = paletteAlpha[entry] ?? 255;
    } else if (colourType === 0 || colourType === 4) {
      // A 16-bit sample keeps its high byte, which comes first.
      data[to] = data[to + 1] = data[to + 2] = pixels[from];
      if (colourType === 4) alpha = pixels[from + sampleBytes];
    } else {
      data[to] = pixels[from];
      data[to + 1] = pixels[from + sampleBytes];
      data[to + 2] = pixels[from + sampleBytes * 2];
      if (colourType === 6) alpha = pixels[from + sampleBytes * 3];
    }
    if (hasAlpha) {
      data[to + 3] = alpha;
      if (alpha !== 255) opaque = false;
    }
  }
  if (!hasAlpha || !opaque) return { width, height, channels, data };

  // Nothing in it is see-through: the alpha channel is dropped.
  const rgb = new Uint8Array(width * height * 3);
  for (let from = 0, to = 0; to < rgb.length; from += 4, to += 3) {
    rgb[to] = data[from];
    rgb[to + 1] = data[from + 1];
    rgb[to + 2] = data[from + 2];
  }
  return { width, height, channels: 3, data: rgb };
}

// Catmull-Rom, the usual bicubic curve.
function cubic(distance: number): number {
  const x = Math.abs(distance);
  if (x < 1) return 1.5 * x * x * x - 2.5 * x * x + 1;
  if (x < 2) return -0.5 * x * x * x + 2.5 * x * x - 4 * x + 2;
  return 0;
}

type Taps = { count: number; index: Int32Array; weight: Float32Array };

// For each output pixel along one edge: which source pixels it is made from
// and how much of each. Making the picture smaller widens the curve, so every
// source pixel is counted and nothing shimmers.
function buildTaps(sourceSize: number, targetSize: number, offset: number, span: number): Taps {
  const ratio = span / targetSize;
  const spread = Math.max(1, ratio);
  const support = 2 * spread;
  const count = Math.ceil(support * 2) + 1;
  const index = new Int32Array(targetSize * count);
  const weight = new Float32Array(targetSize * count);
  for (let i = 0; i < targetSize; i += 1) {
    const centre = offset + (i + 0.5) * ratio;
    const start = Math.floor(centre - support);
    let sum = 0;
    for (let t = 0; t < count; t += 1) {
      const j = start + t;
      const w = cubic((j + 0.5 - centre) / spread);
      index[i * count + t] = Math.min(sourceSize - 1, Math.max(0, j));
      weight[i * count + t] = w;
      sum += w;
    }
    for (let t = 0; t < count; t += 1) weight[i * count + t] /= sum;
  }
  return { count, index, weight };
}

// The picture at exactly width x height. Where the shapes differ it is scaled
// to cover and the overhang is cut off evenly from both sides, so nothing is
// stretched.
export function resampleCover(source: Raster, width: number, height: number): Raster {
  const { channels } = source;
  const scale = Math.max(width / source.width, height / source.height);
  const spanX = width / scale;
  const spanY = height / scale;
  const tapsX = buildTaps(source.width, width, (source.width - spanX) / 2, spanX);
  const tapsY = buildTaps(source.height, height, (source.height - spanY) / 2, spanY);

  // Across, then down. Uint8ClampedArray rounds and clamps as it stores.
  const rowLength = width * channels;
  const across = new Uint8ClampedArray(source.height * rowLength);
  for (let y = 0; y < source.height; y += 1) {
    const sourceRow = y * source.width * channels;
    const targetRow = y * rowLength;
    for (let x = 0; x < width; x += 1) {
      const tap = x * tapsX.count;
      for (let c = 0; c < channels; c += 1) {
        let sum = 0;
        for (let t = 0; t < tapsX.count; t += 1) sum += source.data[sourceRow + tapsX.index[tap + t] * channels + c] * tapsX.weight[tap + t];
        across[targetRow + x * channels + c] = sum;
      }
    }
  }

  const data = new Uint8ClampedArray(height * rowLength);
  const sums = new Float32Array(rowLength);
  for (let y = 0; y < height; y += 1) {
    sums.fill(0);
    const tap = y * tapsY.count;
    for (let t = 0; t < tapsY.count; t += 1) {
      const w = tapsY.weight[tap + t];
      if (w === 0) continue;
      const from = tapsY.index[tap + t] * rowLength;
      for (let k = 0; k < rowLength; k += 1) sums[k] += across[from + k] * w;
    }
    data.set(sums, y * rowLength);
  }
  return { width, height, channels, data };
}

export async function encodePng(raster: Raster, dpi: number): Promise<Buffer> {
  const { width, height, channels, data } = raster;
  const stride = width * channels;
  // Each row is stored as its difference from the row above (the "Up" filter).
  const raw = Buffer.allocUnsafe(height * (stride + 1));
  for (let y = 0, to = 0; y < height; y += 1) {
    raw[to] = 2;
    to += 1;
    const row = y * stride;
    for (let i = 0; i < stride; i += 1, to += 1) raw[to] = (data[row + i] - (y > 0 ? data[row - stride + i] : 0)) & 0xff;
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 4 ? 6 : 2;
  return Buffer.concat([SIGNATURE, writeChunk("IHDR", header), dpiChunk(dpi), writeChunk("IDAT", await deflate(raw, { level: 6 })), writeChunk("IEND", Buffer.alloc(0))]);
}
