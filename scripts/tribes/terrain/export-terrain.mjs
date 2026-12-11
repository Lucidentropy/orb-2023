import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { lzhuf } from './lzhuf.mjs';

// Builds a map's terrain file (heights, light, tile slot and flags per square), its tile sheet and the
// world's sky from the game's files.
//
//   node scripts/tribes/terrain/export-terrain.mjs <map.dtb> <world.day.ppl> <world dir> <terrain.bin> <tiles.png> <sky.png>
//
// <map.dtb> is the mission's terrain from its volume and <world dir> the world's extracted volume
// (T:/trorbs/extract/lush). Broadside's .dtb and lush palette are in data/tribes/terrain-source.
const [, , dtbFile, palette, lush, outBin, outTiles, outSky] = process.argv;
const p = readFileSync(palette);
const pals = {};
for (let k = 0, o = 52; k < p.readUInt32LE(4); k++, o += 1032)
	pals[p.readInt32LE(o + 1024)] = p.slice(o, o + 1024);
const files = Object.fromEntries(readdirSync(lush).map((f) => [f.toLowerCase(), f]));
const bmp = (name) => {
	const b = readFileSync(`${lush}/${files[name.toLowerCase()]}`);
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
	return { w, h, data, pal: pals[b.readUInt32LE(b.length - 4)] };
};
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

const names = [
	...readFileSync(`${lush}/lush.dml`)
		.toString('latin1')
		.matchAll(/[A-Za-z0-9_]+\.bmp/gi)
].map((m) => m[0]);
const { H, M, L, low, span } = readDtb(readFileSync(dtbFile));
const used = [...new Set(Array.from({ length: 65536 }, (_, i) => M[i * 2 + 1]))].sort(
	(a, b) => a - b
);
const slot = new Map(used.map((m, i) => [m, i]));
const out = Buffer.alloc(65536 * 5);
for (let y = 0; y < 256; y++)
	for (let x = 0; x < 256; x++) {
		const i = y * 256 + x,
			v = y * 257 + x;
		// Heights pack into the map's range, which maps.ts gives as heightRange.
		out.writeUInt16LE(
			Math.max(0, Math.min(65535, Math.round(((H[v] - low) / span) * 65535))),
			i * 2
		);
		const l = L[v];
		out[131072 + i] = Math.round((((l >> 8) & 15) + ((l >> 4) & 15) + (l & 15)) * (255 / 45));
		out[196608 + i] = slot.get(M[i * 2 + 1]);
		out[262144 + i] = M[i * 2] & 7;
	}
writeFileSync(outBin, out);

const T = 64,
	cols = 16,
	rows = Math.ceil(used.length / cols);
const tiles = used.map((m) => bmp(names[m]));
png(outTiles, cols * T, rows * T, (x, y) => {
	const t = tiles[Math.floor(y / T) * cols + Math.floor(x / T)];
	if (!t) return [0, 0, 0];
	const c = t.data[t.w * t.h + (y % T) * T + (x % T)] * 4;
	return [t.pal[c], t.pal[c + 1], t.pal[c + 2]];
});
const sky = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => bmp(`lsky${i}.bmp`));
png(outSky, 8 * 128, 128, (x, y) => {
	const t = sky[Math.floor(x / 128)];
	const c = t.data[y * 128 + (x % 128)] * 4;
	return [t.pal[c], t.pal[c + 1], t.pal[c + 2]];
});
const hz = pals[506];
console.log('tiles', used.length);
console.log('maps.ts: heightRange:', [low, span], 'haze colour:', [
	hz[254 * 4],
	hz[254 * 4 + 1],
	hz[254 * 4 + 2]
]);

/** The .dtb's LZH-packed blocks: 257 x 257 float heights, then two bytes (flags, material) per square, then light. */
function readDtb(b) {
	let p = 8 + 4 + 16 + 8;
	// The height range, kept to the two decimals maps.ts uses.
	const [min, max] = [b.readFloatLE(p), b.readFloatLE(p + 4)];
	const low = +min.toFixed(2);
	const span = +(max - min).toFixed(2);
	p += 8;
	const [sx, sy] = [b.readInt32LE(p), b.readInt32LE(p + 4)];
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
	while (at < b.length - 4 && b.readUInt32LE(at) !== 257 * 257 * 2) at++;
	const l = lzhuf(b, at + 4, b.readUInt32LE(at));
	return {
		low,
		span,
		H: new Float32Array(h.out.buffer.slice(0)),
		M: Buffer.from(m.out),
		L: new Uint16Array(l.out.buffer.slice(0, b.readUInt32LE(at)))
	};
}
