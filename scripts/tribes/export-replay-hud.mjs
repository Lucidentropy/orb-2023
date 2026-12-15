// Usage: node scripts/tribes/export-replay-hud.mjs <Tribes folder>
// Writes the bitmaps Tribes.exe draws its HUD from as PNGs for the replay header's HUD.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

const install = process.argv[2];
const output = 'static/images/tribes/replay/hud';
// [volume, bitmap]: the meter plate, compass and radar come from Entities.vol, the rest from Interface.vol.
const bitmaps = {
	plate: ['Entities', 'hudtrans.bmp'],
	compass: ['Entities', 'Compass.bmp'],
	radar: ['Entities', 'ping.bmp'],
	pinged: ['Interface', 'HP_PingedHi.bmp'],
	health: ['Interface', 'HH_Icon_Green.bmp'],
	energy: ['Interface', 'HJ_Icon_Green.bmp'],
	'end-green': ['Interface', 'HH_End_Green.bmp'],
	'end-yellow': ['Interface', 'HH_End_Yellow.bmp'],
	'end-red': ['Interface', 'HH_End_Red.bmp'],
	'end-energy': ['Interface', 'HJ_End_Green.bmp']
};
/** The see-through fill of the HUD panels (palette index 2 of the 1977 bitmaps), as the game blends it. */
const TRANSLUCENT = { index: 2, alpha: 128 };

function volume(path) {
	const vol = readFileSync(path);
	const dirStart = vol.readUInt32LE(4);
	const namesSize = vol.readUInt32LE(dirStart + 4);
	const names = vol.toString('latin1', dirStart + 8, dirStart + 8 + namesSize).split('\0');
	const directory = dirStart + 16 + namesSize + (namesSize & 1);
	return (name) => {
		const index = names.findIndex((n) => n.toLowerCase() === name.toLowerCase());
		if (index < 0) throw new Error(`${name} is not in ${path}`);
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
// Interface bitmaps name palette 0, which the game draws with the shared palette 0xffffffff.
const paletteFor = (id) => palettes.get(id === 0 ? 0xffffffff : id);

function png(width, height, rgba) {
	const rows = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y++)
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
	header.writeUInt32BE(height, 4);
	header[8] = 8;
	header[9] = 6;
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(rows)),
		chunk('IEND', Buffer.alloc(0))
	]);
}

const volumes = {
	Entities: volume(join(install, 'base', 'Entities.vol')),
	Interface: volume(join(install, 'base', 'Interface.vol'))
};
mkdirSync(output, { recursive: true });
for (const file of readdirSync(output)) rmSync(join(output, file));
for (const [name, [vol, file]] of Object.entries(bitmaps)) {
	// A PBMP: a head chunk with width and height, 8-bit rows padded to 4 bytes, then its palette id.
	// Index 0 is clear.
	const bitmap = volumes[vol](file);
	const width = bitmap.readUInt32LE(20);
	const height = bitmap.readUInt32LE(24);
	const stride = (width + 3) & ~3;
	const data = bitmap.indexOf('data') + 8;
	const paletteId = bitmap.readUInt32LE(bitmap.indexOf('PiDX') + 8);
	const palette = paletteFor(paletteId);
	const rgba = Buffer.alloc(width * height * 4);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const c = bitmap[data + y * stride + x];
			if (!c) continue;
			const at = (y * width + x) * 4;
			palette.copy(rgba, at, c * 4, c * 4 + 3);
			rgba[at + 3] = paletteId === 1977 && c === TRANSLUCENT.index ? TRANSLUCENT.alpha : 255;
		}
	writeFileSync(join(output, `${name}.png`), png(width, height, rgba));
	console.log(`${name}.png ${width}x${height} from ${file}`);
}
