// Генерирует тёмнотемные версии логотипов партнёров из обычных:
//   * Sibur: убирает белый ореол (matte), оставшийся от выравнивания по белому фону.
//   * Rosneft: делает надпись светлой и обводит орла белым контуром нужной ширины.
// Результат — <name>-dark.png в public/partners/. Запуск: npm run partners:dark
import { promises as fs } from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIR = path.join(process.cwd(), "public", "partners");

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function decodePng(buffer) {
  const w = buffer.readUInt32BE(16);
  const h = buffer.readUInt32BE(20);
  const bitDepth = buffer[24];
  const colorType = buffer[25];
  const interlace = buffer[28];
  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`unsupported PNG (bitDepth=${bitDepth}, interlace=${interlace})`);
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`unsupported color type ${colorType}`);

  let o = 8;
  const idat = [];
  let palette = [];
  let trns = null;
  while (o < buffer.length) {
    const len = buffer.readUInt32BE(o);
    const type = buffer.toString("ascii", o + 4, o + 8);
    const data = buffer.subarray(o + 8, o + 8 + len);
    if (type === "PLTE") {
      for (let i = 0; i < data.length; i += 3) palette.push([data[i], data[i + 1], data[i + 2]]);
    } else if (type === "tRNS") {
      trns = data;
    } else if (type === "IDAT") {
      idat.push(data);
    }
    o += 12 + len;
    if (type === "IEND") break;
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = channels;
  const stride = w * bpp;
  const out = Buffer.alloc(stride * h);
  let pos = 0;
  for (let y = 0; y < h; y++) {
    const ft = raw[pos++];
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let v = raw[pos++];
      switch (ft) {
        case 1: v += a; break;
        case 2: v += b; break;
        case 3: v += Math.floor((a + b) / 2); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          break;
        }
      }
      out[y * stride + x] = v & 255;
    }
  }

  const pixel = (x, y) => {
    const i = y * stride + x * bpp;
    switch (colorType) {
      case 0: return [out[i], out[i], out[i], 255];
      case 2: return [out[i], out[i + 1], out[i + 2], 255];
      case 3: {
        const idx = out[i];
        const [r, g, b] = palette[idx] ?? [0, 0, 0];
        return [r, g, b, trns && idx < trns.length ? trns[idx] : 255];
      }
      case 4: return [out[i], out[i], out[i], out[i + 1]];
      default: return [out[i], out[i + 1], out[i + 2], out[i + 3]];
    }
  };

  return { w, h, pixel };
}

function encodeRgba(w, h, pixel) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  let p = 0;
  for (let y = 0; y < h; y++) {
    raw[p++] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x, y);
      raw[p++] = r;
      raw[p++] = g;
      raw[p++] = b;
      raw[p++] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function modeColor(width, height, pixel) {
  const counts = new Map();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y);
      if (a < 250) continue;
      const key = `${r},${g},${b}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  let best = [0, 0, 0];
  let bestCount = -1;
  for (const [key, count] of counts) {
    if (count > bestCount) {
      bestCount = count;
      best = key.split(",").map(Number);
    }
  }
  return best;
}

function diskOffsets(radius) {
  const offsets = [];
  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= r2) offsets.push([dx, dy]);
    }
  }
  return offsets;
}

async function load(name) {
  const { w, h, pixel } = decodePng(await fs.readFile(path.join(DIR, name)));
  return { w, h, pixel };
}

async function writeTarget(name, w, h, pixel) {
  const target = path.join(DIR, name);
  await fs.writeFile(target, encodeRgba(w, h, pixel));
  console.log(`${name}: ${w}x${h}`);
}

// Sibur: логотип полностью одного цвета поверх белого фона. Восстанавливаем
// альфу по каналу с максимальным контрастом и обнуляем белый ореол.
async function makeSiburDark() {
  const { w, h, pixel } = await load("sibur.png");
  const fg = modeColor(w, h, pixel);
  const ch = [0, 1, 2].reduce((best, i) => (255 - fg[i] > 255 - fg[best] ? i : best), 0);
  const denom = 255 - fg[ch];
  const out = (x, y) => {
    const px = pixel(x, y);
    if (px[3] < 8) return [0, 0, 0, 0];
    const alpha = denom > 0 ? clamp01((255 - px[ch]) / denom) : 1;
    return [fg[0], fg[1], fg[2], Math.round(alpha * 255)];
  };
  console.log(`sibur.png: ink=${fg.join(",")} channel=${ch}`);
  await writeTarget("sibur-dark.png", w, h, out);
}

// Rosneft: орёл (x < SPLIT) остаётся тёмным, надпись (x >= SPLIT) — светлая,
// вокруг орла рисуется белый контур ширины RADIUS.
async function makeRosneftDark() {
  const { w, h, pixel } = await load("rosneft.png");
  const SPLIT = 120;
  const RADIUS = 7;
  const WHITE_TEXT = [245, 245, 245];
  const WHITE_OUTLINE = [255, 255, 255];
  const isInk = (r, g, b, a) => a >= 8 && lum(r, g, b) < 235;

  const emblemMask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x, y);
      if (x < SPLIT && isInk(r, g, b, a)) emblemMask[y * w + x] = 1;
    }
  }

  const offsets = diskOffsets(RADIUS);
  const nearEmblem = (x, y) => {
    for (const [dx, dy] of offsets) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (emblemMask[ny * w + nx]) return true;
    }
    return false;
  };

  const out = (x, y) => {
    const [r, g, b, a] = pixel(x, y);
    const ink = isInk(r, g, b, a);
    if (x >= SPLIT) {
      if (ink) return [...WHITE_TEXT, a];
      return nearEmblem(x, y) ? [...WHITE_OUTLINE, 255] : [0, 0, 0, 0];
    }
    if (ink) return [r, g, b, a];
    return nearEmblem(x, y) ? [...WHITE_OUTLINE, 255] : [0, 0, 0, 0];
  };
  console.log(`rosneft.png: split=${SPLIT} radius=${RADIUS}`);
  await writeTarget("rosneft-dark.png", w, h, out);
}

await fs.mkdir(DIR, { recursive: true });
await makeSiburDark();
await makeRosneftDark();
console.log("Done.");
