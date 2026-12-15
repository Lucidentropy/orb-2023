// Usage: node scripts/tribes/export-replay-armors.mjs <Tribes folder>
// Writes the Blood Eagle and Diamond Sword skins of the light, medium and heavy armors as one row of
// 256x256 layers, in the order the replay scene's armorSkins expects.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

const install = process.argv[2];
const output = 'static/images/tribes/replay/armors.png';
const skins = ['harmor', 'larmor', 'marmor'].flatMap((armor) =>
	['beagle', 'dsword'].map((team) => `${team}.${armor}.bmp`)
);
const SIZE = 256;

function volume(path) {
	const vol = readFileSync(path);
	const dirStart = vol.readUInt32LE(4);
	const namesSize = vol.readUInt32LE(dirStart + 4);
	const names = vol.toString('latin1', dirStart + 8, dirStart + 8 + namesSize).split('\0');
	const directory = dirStart + 16 + namesSize + (namesSize & 1);
	return (name) => {
		const index = names.indexOf(name);
		const start = vol.readUInt32LE(directory + index * 17 + 8) + 8;
		return vol.subarray(start, start + vol.readUInt32LE(directory + index * 17 + 12));
	};
}

const ppl = volume(join(install, 'base', 'lushWorld.vol'))('lush.day.ppl');
const palettes = new Map();
for (let i = 0; i < ppl.readUInt32LE(4); i++) {
	const at = 52 + i * 1032;
	palettes.set(ppl.readUInt32LE(at + 1024), ppl.subarray(at, at + 1024));
}

const width = SIZE * skins.length;
const rgba = Buffer.alloc(width * SIZE * 4);
skins.forEach((file, layer) => {
	const bitmap = readFileSync(join(install, 'extract', file));
	if (bitmap.readUInt32LE(20) !== SIZE || bitmap.readUInt32LE(24) !== SIZE)
		throw new Error(`${file} is not ${SIZE}x${SIZE}`);
	const palette = palettes.get(bitmap.readUInt32LE(bitmap.indexOf('PiDX') + 8));
	const data = bitmap.indexOf('data') + 8;
	for (let y = 0; y < SIZE; y++)
		for (let x = 0; x < SIZE; x++) {
			const at = (y * width + layer * SIZE + x) * 4;
			palette.copy(rgba, at, bitmap[data + y * SIZE + x] * 4, bitmap[data + y * SIZE + x] * 4 + 3);
			rgba[at + 3] = 255;
		}
});

const rows = Buffer.alloc((width * 4 + 1) * SIZE);
for (let y = 0; y < SIZE; y++)
	rgba.copy(rows, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
const chunk = (type, data) => {
	const out = Buffer.alloc(12 + data.length);
	out.writeUInt32BE(data.length, 0);
	out.write(type, 4, 'latin1');
	data.copy(out, 8);
	out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)) >>> 0, 8 + data.length);
	return out;
};
const header = Buffer.alloc(13);
header.writeUInt32BE(width, 0);
header.writeUInt32BE(SIZE, 4);
header[8] = 8;
header[9] = 6;
writeFileSync(
	output,
	Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(rows)),
		chunk('IEND', Buffer.alloc(0))
	])
);
console.log(`${output}: ${skins.join(', ')}`);
