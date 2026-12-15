// Reading the game's palettes and bitmaps, and writing the model files and texture sheets the
// replay scene loads.
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

/** A .ppl palette file's palettes, 256 RGBA entries each, by palette id. */
export function readPalettes(file) {
	const p = readFileSync(file);
	const pals = {};
	for (let k = 0, o = 52; k < p.readUInt32LE(4); k++, o += 1032)
		pals[p.readInt32LE(o + 1024)] = p.slice(o, o + 1024);
	return pals;
}

/**
 * Returns a reader for bitmaps by lower-case name: size, flags, 8-bit pixels and the palette its
 * PiDX names. `rgb:r,g,b` names a material's solid colour. `pathOf(name)` finds the file.
 */
export function bitmapReader(pathOf, pals) {
	return (name) => {
		if (name.startsWith('rgb:')) {
			const c = name.slice(4).split(',').map(Number);
			return { w: 1, h: 1, data: [0], pal: [...c, 255] };
		}
		const b = readFileSync(pathOf(name));
		let i = 8,
			w = 0,
			h = 0,
			flags = 0,
			data = null;
		while (i + 8 <= b.length) {
			const id = b.slice(i, i + 4).toString('latin1'),
				n = b.readUInt32LE(i + 4);
			if (id === 'head') {
				w = b.readUInt32LE(i + 12);
				h = b.readUInt32LE(i + 16);
				flags = b.readUInt32LE(i + 24);
			}
			if (id === 'data') data = b.slice(i + 8, i + 8 + n);
			i += 8 + n;
		}
		return { w, h, data, flags, pal: pals[b.readUInt32LE(b.length - 4)] };
	};
}

/**
 * Writes a models file: a uint32 length, the JSON metadata, then the vertices (12 float32 each)
 * and uint32 triangle indices.
 */
export function writeModels(file, meta, floats, indices) {
	const json = Buffer.from(JSON.stringify(meta));
	const head = Buffer.alloc(4);
	head.writeUInt32LE(json.length);
	const pad = Buffer.alloc((4 - ((4 + json.length) % 4)) % 4, 32);
	const fl = Buffer.from(new Float32Array(floats).buffer);
	const ix = Buffer.from(new Uint32Array(indices).buffer);
	writeFileSync(file, Buffer.concat([head, json, pad, fl, ix]));
}

/** Writes an 8-bit RGB PNG from rows that each start with a filter byte of 0. */
export function writeRgbPng(file, W, H, raw) {
	const chunk = (type, data) => {
		const out = Buffer.alloc(12 + data.length);
		out.writeUInt32BE(data.length, 0);
		out.write(type, 4, 'latin1');
		data.copy(out, 8);
		out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)) >>> 0, 8 + data.length);
		return out;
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
}

/** Texture cells are 256 pixels, the largest the game uses, so none lose resolution; eight to a row. */
export const CELL = 256;
const COLS = 8;

/** Writes one texture per cell, in texList order, for the scene's texture array. */
export function writeTextureSheet(file, texList, bmp) {
	const W = COLS * CELL,
		H = Math.max(1, Math.ceil(texList.length / COLS)) * CELL;
	const raw = Buffer.alloc((W * 3 + 1) * H);
	texList.forEach((name, k) => {
		const t = bmp(name);
		for (let y = 0; y < CELL; y++)
			for (let x = 0; x < CELL; x++) {
				const sx = Math.floor((x * t.w) / CELL),
					sy = Math.floor((y * t.h) / CELL);
				const c = t.data[sy * t.w + sx] * 4;
				raw.set(
					[t.pal[c], t.pal[c + 1], t.pal[c + 2]],
					(Math.floor(k / COLS) * CELL + y) * (W * 3 + 1) + 1 + ((k % COLS) * CELL + x) * 3
				);
			}
	});
	writeRgbPng(file, W, H, raw);
}
