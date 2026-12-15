// Usage: node scripts/tribes/export-replay-weapons.mjs <Tribes folder>
// Run after extracting the weapon shapes and their bitmaps with WinVol.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { readDts } from './read-dts.mjs';

const install = process.argv[2];
const dir = join(install, 'extract');
const files = new Map(readdirSync(dir).map((name) => [name.toLowerCase(), join(dir, name)]));
const weapons = {
	disc: 'disc',
	chaingun: 'chaingun',
	blaster: 'energygun',
	plasma: 'plasma',
	'grenade-launcher': 'grenadel',
	mortar: 'mortargun',
	'laser-rifle': 'sniper',
	'targeting-laser': 'paintgun',
	elf: 'shotgun',
	repair: 'repairgun',
	grenade: 'grenade',
	mine: 'mine',
	'disc-shell': ['discb', /^disc$/i],
	'disc-glow': ['discb', /^(geosphere|box)/i],
	tracer: 'tracer',
	'mortar-shell': 'mortar',
	'plasma-bolt': 'plasmabolt',
	'fusion-bolt': 'fusionbolt'
};
// Glow and effect bitmaps keep their palette alpha and are drawn additively.
const translucent = new Set([
	'discglow1.bmp',
	'discglow2.bmp',
	'chainflash1.bmp',
	'plasmabolt.bmp',
	'fusion00.bmp'
]);
const output = 'static/images/tribes/replay';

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

const vertices = [];
const models = {};
const layers = new Map();
for (const [name, source] of Object.entries(weapons)) {
	const [model, only] = Array.isArray(source) ? source : [source];
	const dts = readDts(files.get(model + '.dts'));
	const first = vertices.length / 12;
	for (const { mat, pts, obj } of dts.triangles(false)) {
		if (/^(bounds|collision|hulk|debris|shadow|flash)/i.test(obj)) continue;
		if (only && !only.test(obj)) continue;
		const material = dts.materials[mat];
		const texture = material.file ? material.file.toLowerCase() : material.rgb.join(',');
		if (!layers.has(texture)) layers.set(texture, layers.size);
		const [a, b, c] = pts.map(({ p }) => p);
		const u = b.map((v, k) => v - a[k]);
		const v = c.map((v, k) => v - a[k]);
		const normal = [
			u[1] * v[2] - u[2] * v[1],
			u[2] * v[0] - u[0] * v[2],
			u[0] * v[1] - u[1] * v[0]
		];
		const length = Math.hypot(...normal);
		if (length < 0.00001) continue;
		for (const { p, uv } of pts) {
			// The heavy armor's full-detail right-hand attachment is node 10.
			vertices.push(...p, ...uv, layers.get(texture), ...normal.map((n) => n / length), 10, -1, -1);
		}
	}
	models[name] = { first, count: vertices.length / 12 - first };
}

/** Two crossed quads facing +x and +z, for flat effect bitmaps. */
function crossedQuads(layer, edgeAt, along) {
	for (const vertical of [false, true]) {
		for (const [u, v] of [
			[0, 0],
			[1, 0],
			[1, 1],
			[0, 0],
			[1, 1],
			[0, 1]
		]) {
			const edge = edgeAt(v);
			vertices.push(
				vertical ? 0 : edge,
				along(u),
				vertical ? edge : 0,
				u,
				v,
				layer,
				vertical ? 1 : 0,
				0,
				vertical ? 0 : 1,
				10,
				-1,
				-1
			);
		}
	}
}

const flashLayer = layers.size;
layers.set('chainflash1.bmp', flashLayer);
const flashFirst = vertices.length / 12;
crossedQuads(
	flashLayer,
	(v) => (v - 0.5) * 0.42,
	(u) => 0.48 + 0.55 * u
);
models['chaingun-flash'] = { first: flashFirst, count: 12 };

// chainspk.dts is a camera-facing cel animation of chn00 to chn09; the draw steps the layer.
const sparkFirst = vertices.length / 12;
for (let frame = 0; frame < 10; frame++) {
	const name = `chn0${frame}.bmp`;
	translucent.add(name);
	layers.set(name, layers.size);
}
crossedQuads(
	layers.get('chn00.bmp'),
	(v) => v - 0.5,
	(u) => u - 0.5
);
models['chain-spark'] = { first: sparkFirst, count: 12 };

const size = 128;
const columns = 8;
const width = columns * size;
const height = Math.ceil(layers.size / columns) * size;
const image = Buffer.alloc((width * 4 + 1) * height);
for (const [texture, layer] of layers) {
	const colors = texture.split(',').map(Number);
	const bmp = files.has(texture) ? readFileSync(files.get(texture)) : null;
	const w = bmp?.readUInt32LE(20) ?? 1;
	const h = bmp?.readUInt32LE(24) ?? 1;
	const pixels = bmp ? bmp.indexOf('data') + 8 : 0;
	const palette = bmp ? palettes.get(bmp.readUInt32LE(bmp.indexOf('PiDX') + 8)) : null;
	for (let y = 0; y < size; y++) {
		const out = (Math.floor(layer / columns) * size + y) * (width * 4 + 1) + 1;
		for (let x = 0; x < size; x++) {
			const destination = out + ((layer % columns) * size + x) * 4;
			if (bmp && palette) {
				const index = bmp[pixels + Math.floor((y * h) / size) * w + Math.floor((x * w) / size)] * 4;
				image.set(palette.subarray(index, index + 3), destination);
				image[destination + 3] = translucent.has(texture) ? palette[index + 3] : 255;
			} else image.set(colors.length === 3 ? [...colors, 255] : [160, 160, 160, 255], destination);
		}
	}
}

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
ihdr.writeUInt32BE(height, 4);
ihdr[8] = 8;
ihdr[9] = 6;
writeFileSync(
	join(output, 'weapons.png'),
	Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(image)),
		chunk('IEND', Buffer.alloc(0))
	])
);
const meta = Buffer.from(JSON.stringify({ models, layers: layers.size }));
const header = Buffer.alloc(Math.ceil((4 + meta.length) / 4) * 4, 32);
header.writeUInt32LE(meta.length);
meta.copy(header, 4);
writeFileSync(
	join(output, 'weapons.bin'),
	Buffer.concat([header, Buffer.from(new Float32Array(vertices).buffer)])
);
