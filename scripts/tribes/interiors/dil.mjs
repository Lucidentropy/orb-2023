import { readFileSync } from 'node:fs';

/**
 * Reads an ITRMissionLighting (.dil): per lit surface, a Huffman-coded map of 16-bit colours.
 * Returns maps in surface order (only surfaces flagged 0x40 in the .dig have one).
 */
export function readDil(file) {
	const b = readFileSync(file);
	const n = b.readUInt32LE(56);
	const dataSize = b.readUInt32LE(60);
	const D = 64 + n * 12;
	const entries = [...Array(n)].map((_, i) => {
		const q = 64 + i * 12;
		return {
			index: b.readUInt32LE(q) & 0x3fffffff,
			flag: b.readUInt32LE(q) >>> 30,
			extra: b.readUInt32LE(q + 4),
			w: b[q + 8],
			h: b[q + 9],
			x: b[q + 10],
			y: b[q + 11]
		};
	});
	let p = D + dataSize;
	const pre = b.readUInt32LE(p);
	const flag = b[p + 4];
	p += 5;
	const nInternal = b.readUInt32LE(p);
	const nLeaves = b.readUInt32LE(p + 4);
	p += 8;
	const kids = [...Array(nInternal * 2)].map((_, k) => b.readInt32LE(p + k * 4));
	p += nInternal * 8;
	const palette = [...Array(nLeaves)].map((_, k) => b.readUInt32LE(p + k * 4));
	p += nLeaves * 4;
	const root = 0;
	const maps = entries.map((e, i) => {
		const start = (D + e.index) * 8;
		const end = (D + (i + 1 < n ? entries[i + 1].index : dataSize)) * 8;
		let bit = start;
		const px = new Uint16Array(e.w * e.h);
		for (let k = 0; k < px.length; k++) {
			let node = root;
			for (;;) {
				const v = (b[bit >> 3] >> (bit & 7)) & 1;
				bit++;
				const next = v ? kids[node * 2] : kids[node * 2 + 1];
				if (next < 0) {
					px[k] = palette[-next - 1];
					break;
				}
				node = next;
			}
		}
		return { ...e, px, used: bit - start, room: end - start };
	});
	return {
		maps,
		palette,
		nInternal,
		nLeaves,
		pre,
		flag,
		tailAfterPalette: b.length - p,
		shift: b.readUInt32LE(36)
	};
}
