// Обрезает белые поля у логотипов партнёров в public/partners/,
// добавляет ровный отступ и сохраняет как PNG (RGBA).
// Запуск: npm run partners
import { promises as fs } from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIR = path.join(process.cwd(), "public", "partners");
const PAD = 10;
const WHITE = 250;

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

const isBackground = ([r, g, b, a]) => a < 16 || (r >= WHITE && g >= WHITE && b >= WHITE);

await fs.mkdir(DIR, { recursive: true });
const files = (await fs.readdir(DIR)).filter((f) => f.toLowerCase().endsWith(".png"));
let done = 0;

for (const file of files) {
  const target = path.join(DIR, file);
  const { w, h, pixel } = decodePng(await fs.readFile(target));

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isBackground(pixel(x, y))) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) continue;

  const nw = maxX - minX + 1 + PAD * 2;
  const nh = maxY - minY + 1 + PAD * 2;
  const getPixel = (x, y) => {
    const sx = x - PAD + minX;
    const sy = y - PAD + minY;
    if (sx < minX || sx > maxX || sy < minY || sy > maxY) return [0, 0, 0, 0];
    const px = pixel(sx, sy);
    return isBackground(px) ? [0, 0, 0, 0] : px;
  };

  await fs.writeFile(target, encodeRgba(nw, nh, getPixel));
  done += 1;
  console.log(`${file}: ${w}x${h} -> ${nw}x${nh}`);
}

console.log(`Done. Trimmed ${done} logo(s).`);
