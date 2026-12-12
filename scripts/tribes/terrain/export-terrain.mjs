import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import { lzhuf } from './lzhuf.mjs';

// Builds a map's terrain file (heights, light, tile slot and flags per square), its tile sheet and the
// world's sky from the game's files.
//
//   node scripts/tribes/terrain/export-terrain.mjs <map.dtb> <palette.ppl> <world dir> <terrain.bin> <tiles.png> [sky.png] [--index <map.dtf>] [--sky-list <list.dml>]
//
// <map.dtb> is the mission's terrain from its volume and <world dir> the world's extracted volume
// (T:/trorbs/extract/lush). Broadside's .dtb and lush palette are in data/tribes/terrain-source.
const { positionals, values } = parseArgs({
	allowPositionals: true,
	options: { index: { type: 'string' }, 'sky-list': { type: 'string' } }
});
const [dtbFile, palette, world, outBin, outTiles, outSky] = positionals;
if (!outTiles || (values['sky-list'] && !outSky)) throw new Error('Expected terrain and tile output paths, plus a sky output path when using --sky-list');
const p = readFileSync(palette);
const pals = {};
for (let k = 0, o = 52; k < p.readUInt32LE(4); k++, o += 1032)
	pals[p.readInt32LE(o + 1024)] = p.slice(o, o + 1024);
const files = Object.fromEntries(readdirSync(world).map((f) => [f.toLowerCase(), f]));
function worldFile(name) {
	const file = files[name.toLowerCase()];
	if (!file) throw new Error(`Missing world asset ${name} in ${world}`);
	return `${world}/${file}`;
}
const bmp = (name) => {
	const b = readFileSync(worldFile(name));
	let i = 8,
		w = 0,
		h = 0,
		data = null;
	while (i + 8 <= b.length) {
		const id = b.slice(i, i + 4).toString('latin1'),
			n = b.readUInt32LE(i + 4);
		if (id === 'head') {
			w = b.readUInt32LE(i + 12);
			h = b.readUInt32LE(i + 16);
		}
		if (id === 'data') data = b.slice(i + 8, i + 8 + n);
		i += 8 + n;
	}
	const paletteId = b.readUInt32LE(b.length - 4);
	const pal = pals[paletteId];
	if (!pal) throw new Error(`Palette ${palette} does not contain ID ${paletteId} for ${name}`);
	return { w, h, data, pal };
};
function sampleBitmap({ w, h, data, pal }, x, y, size) {
	let offset = 0;
	let stride = (w + 3) & ~3;
	while (w > size && h > size) {
		const halfW = w >> 1, halfH = h >> 1;
		const nextOffset = offset + stride * h;
		const nextStride = (halfW + 3) & ~3;
		if (nextOffset + nextStride * halfH > data.length) break;
		offset = nextOffset;
		w = halfW;
		h = halfH;
		stride = nextStride;
	}
	const c = data[offset + Math.floor(y * h / size) * stride + Math.floor(x * w / size)] * 4;
	return pal.subarray(c, c + 3);
}
const png = (file, W, H, rgbAt) => {
	const raw = Buffer.alloc((W * 3 + 1) * H);
	for (let y = 0; y < H; y++)
		for (let x = 0; x < W; x++) raw.set(rgbAt(x, y), y * (W * 3 + 1) + 1 + x * 3);
	const crc = (buf) => {
		let c = ~0;
		for (const x of buf) {
			c ^= x;
			for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
		}
		return ~c >>> 0;
	};
	const chunk = (t, d) => {
		const l = Buffer.alloc(4);
		l.writeUInt32BE(d.length);
		const td = Buffer.concat([Buffer.from(t), d]);
		const c = Buffer.alloc(4);
		c.writeUInt32BE(crc(td));
		return Buffer.concat([l, td, c]);
	};
	const ih = Buffer.alloc(13);
	ih.writeUInt32BE(W);
	ih.writeUInt32BE(H, 4);
	ih[8] = 8;
	ih[9] = 2;
	writeFileSync(
		file,
		Buffer.concat([
			Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
			chunk('IHDR', ih),
			chunk('IDAT', deflateSync(raw, { level: 9 })),
			chunk('IEND', Buffer.alloc(0))
		])
	);
};

let terrainMaterials = 'lush.dml';
if (values.index) {
	const dtf = readFileSync(values.index);
	if (dtf.toString('latin1', 0, 4) !== 'GFIL') throw new Error(`Unsupported terrain index: ${values.index}`);
	terrainMaterials = dtf.toString('latin1', 16, 16 + dtf.readUInt32LE(12)).split('\0', 1)[0];
}
const names = materialNames(readFileSync(worldFile(terrainMaterials)));
const { H, M, L, low, span, size } = readDtb(readFileSync(dtbFile));
const area = size * size;
const used = [...new Set(Array.from({ length: area }, (_, i) => M[i * 2 + 1]))].sort(
	(a, b) => a - b
);
const slot = new Map(used.map((m, i) => [m, i]));
const out = Buffer.alloc(area * 5);
for (let y = 0; y < size; y++)
	for (let x = 0; x < size; x++) {
		const i = y * size + x,
			v = y * (size + 1) + x;
		// Heights pack into the map's range, which maps.ts gives as heightRange.
		out.writeUInt16LE(
			Math.max(0, Math.min(65535, Math.round(((H[v] - low) / span) * 65535))),
			i * 2
		);
		const l = L[v];
		out[area * 2 + i] = Math.round((((l >> 8) & 15) + ((l >> 4) & 15) + (l & 15)) * (255 / 45));
		out[area * 3 + i] = slot.get(M[i * 2 + 1]);
		// Low three bits orient the tile. Empty levels in bits 3–5 open the terrain.
		out[area * 4 + i] = M[i * 2] & 0x3f;
	}
writeFileSync(outBin, out);

const T = 64,
	cols = 16,
	rows = Math.ceil(used.length / cols);
const tiles = used.map((m) => {
	if (!names[m]) throw new Error(`No terrain texture for material index ${m}`);
	return bmp(names[m]);
});
png(outTiles, cols * T, rows * T, (x, y) => {
	const t = tiles[Math.floor(y / T) * cols + Math.floor(x / T)];
	if (!t) return [0, 0, 0];
	return sampleBitmap(t, x % T, y % T, T);
});
if (outSky) {
	const names = values['sky-list']
		? materialNames(readFileSync(worldFile(values['sky-list'])))
		: Array.from({ length: 8 }, (_, i) => `lsky${i}.bmp`);
	if (names.length !== 8 && names.length !== 16)
		throw new Error('Expected an eight- or sixteen-panel sky material list');
	const sky = names.map(bmp);
	png(outSky, names.length * 128, 128, (x, y) =>
		sampleBitmap(sky[Math.floor(x / 128)], x % 128, y, 128)
	);
}
console.log('tiles', used.length);
console.log('maps.ts: heightRange:', [low, span]);

/** Read the first detail level of a serialized TS::MaterialList (records are 48 bytes in v2, 60 in v3 and 64 in v4). */
function materialNames(data) {
	const classLength = data.readUInt16LE(8);
	const header = 10 + classLength + (classLength & 1);
	if (
		data.toString('latin1', 0, 4) !== 'PERS' ||
		data.toString('latin1', 10, 10 + classLength) !== 'TS::MaterialList' ||
		![2, 3, 4].includes(data.readUInt32LE(header))
	) throw new Error('Unsupported terrain material list');
	const count = data.readUInt32LE(header + 8);
	const start = header + 12;
	const stride = { 2: 48, 3: 60, 4: 64 }[data.readUInt32LE(header)];
	if (start + stride * count > data.length) throw new Error('Truncated terrain material list');
	return Array.from({ length: count }, (_, index) => {
		const offset = start + stride * index + 16;
		// Bytes after the NUL may still hold part of a previous filename.
		return data.toString('latin1', offset, offset + 32).split('\0', 1)[0];
	});
}

/** The .dtb stores corner heights, per-square flags and materials, then corner lighting. */
function readDtb(b) {
	let p = 8 + 4 + 16 + 8;
	// The height range, kept to the two decimals maps.ts uses.
	const [min, max] = [b.readFloatLE(p), b.readFloatLE(p + 4)];
	const low = +min.toFixed(2);
	const span = +(max - min).toFixed(2);
	p += 8;
	const [sx, sy] = [b.readInt32LE(p), b.readInt32LE(p + 4)];
	if (sx !== sy || sx <= 0) throw new Error(`Unsupported terrain block size: ${sx} × ${sy}`);
	p += 8;
	const h = lzhuf(b, p + 4, b.readUInt32LE(p));
	let q = h.end;
	// The material block's size sits a few bytes past where the height block's bits end.
	for (let d = -4; d <= 8; d++)
		if (b.readUInt32LE(q + d) === sx * sy * 2) {
			q += d;
			break;
		}
	const m = lzhuf(b, q + 4, b.readUInt32LE(q));
	// The light block (a uint16 per corner) is the first block after the materials with that size.
	let at = m.end;
	while (at < b.length - 4 && b.readUInt32LE(at) !== (sx + 1) ** 2 * 2) at++;
	if (at >= b.length - 4) throw new Error('Terrain lighting block not found');
	const l = lzhuf(b, at + 4, b.readUInt32LE(at));
	return {
		size: sx,
		low,
		span,
		H: new Float32Array(h.out.buffer.slice(0)),
		M: Buffer.from(m.out),
		L: new Uint16Array(l.out.buffer.slice(0, b.readUInt32LE(at)))
	};
}
