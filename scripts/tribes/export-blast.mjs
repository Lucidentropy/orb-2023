// Usage: node scripts/tribes/export-blast.mjs <Tribes folder> <shape> <texture prefix>
// e.g. fiery fiery for grenadeExp. Writes <shape>.json and <shape>.png for the replay's blast
// renderer: the explosion mesh's first frame, its cel textures in a row, and its duration.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { readDts } from './read-dts.mjs';

const [, , install, name, prefix] = process.argv;
const output = 'static/images/tribes/replay';
const shape = readFileSync(join(install, 'extract', `${name}.DTS`));

const volume = readFileSync(join(install, 'base', 'lushWorld.vol'));
const dirStart = volume.readUInt32LE(4);
const namesSize = volume.readUInt32LE(dirStart + 4);
const names = volume.toString('latin1', dirStart + 8, dirStart + 8 + namesSize).split('\0');
const directory = dirStart + 16 + namesSize + (namesSize & 1);
const paletteBlock = volume.readUInt32LE(directory + names.indexOf('lush.day.ppl') * 17 + 8) + 8;
const palettes = new Map();
for (let i = 0; i < volume.readUInt32LE(paletteBlock + 4); i++) {
	const at = paletteBlock + 52 + i * 1032;
	palettes.set(volume.readUInt32LE(at + 1024), volume.subarray(at, at + 1024));
}

// The visible mesh is the last CelAnimMesh; earlier ones are bounds.
const mesh = shape.lastIndexOf('TS::CelAnimMesh') + 16;
const [version, count, stride, uvCount, faces, frames] = [0, 1, 2, 3, 4, 5].map((k) =>
	shape.readUInt32LE(mesh + k * 4)
);
if (version !== 3) throw new Error(`Unexpected mesh version ${version}`);
const packed = mesh + 32;
const uv = packed + count * 4;
const triangles = uv + uvCount * 8;
const frame = triangles + faces * 28;
const [sx, sy, sz, ox, oy, oz] = [0, 1, 2, 3, 4, 5].map((k) =>
	shape.readFloatLE(frame + 4 + k * 4)
);
const vertices = [];
for (let face = 0; face < faces; face++) {
	const f = triangles + face * 28;
	for (const k of [0, 2, 4]) {
		const vertex = shape.readUInt32LE(f + k * 4);
		const texcoord = shape.readUInt32LE(f + k * 4 + 4);
		const [x, y, z] = [0, 1, 2].map((a) => shape[packed + vertex * 4 + a]);
		const u = shape.readFloatLE(uv + texcoord * 8);
		const v = shape.readFloatLE(uv + texcoord * 8 + 4);
		vertices.push(
			...[x * sx + ox, y * sy + oy, z * sz + oz, u, v].map((n) => Math.round(n * 1e6) / 1e6)
		);
	}
}

const textures = [
	...shape.toString('latin1').matchAll(new RegExp(`${prefix}\\d\\d\\.bmp`, 'gi'))
].map((m) => m[0]);
const width = 64 * textures.length;
const image = Buffer.alloc((width * 4 + 1) * 64);
textures.forEach((texture, index) => {
	const bmp = readFileSync(join(install, 'extract', texture));
	if (bmp.readUInt32LE(20) !== 64 || bmp.readUInt32LE(24) !== 64)
		throw new Error(`Unexpected texture size for ${texture}`);
	const palette = palettes.get(bmp.readUInt32LE(bmp.indexOf('PiDX') + 8));
	const pixels = bmp.indexOf('data') + 8;
	for (let y = 0; y < 64; y++)
		for (let x = 0; x < 64; x++) {
			const color = bmp[pixels + y * 64 + x] * 4;
			image.set(palette.subarray(color, color + 4), y * (width * 4 + 1) + 1 + (index * 64 + x) * 4);
		}
});

function chunk(type, bytes) {
	const header = Buffer.alloc(8);
	header.writeUInt32BE(bytes.length);
	header.write(type, 4, 4, 'ascii');
	const check = Buffer.alloc(4);
	check.writeUInt32BE(crc32(bytes, crc32(header.subarray(4))));
	return Buffer.concat([header, bytes, check]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(width);
ihdr.writeUInt32BE(64, 4);
ihdr[8] = 8;
ihdr[9] = 6;
writeFileSync(
	join(output, `${name.toLowerCase()}.png`),
	Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(image)),
		chunk('IEND', Buffer.alloc(0))
	])
);
// The first sequence's duration, at the explosions' timeScale of 1.5.
const duration = readDts(join(install, 'extract', `${name}.DTS`)).sequences[0].duration;
writeFileSync(
	join(output, `${name.toLowerCase()}.json`),
	JSON.stringify({
		durationMs: Math.round((duration * 1000) / 1.5),
		frames: textures.length,
		vertices
	}) + '\n'
);
console.log(name, { count, stride, faces, frames, textures: textures.length, duration });
