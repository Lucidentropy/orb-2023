// Builds a map's interiors file (its bases and other buildings, and where it places shapes such as
// stations and turrets), textures and lightmaps from the game's files. The shapes themselves are
// shared by every map: scripts/tribes/export-shapes.mjs.
//
//   node scripts/tribes/interiors/export-interiors.mjs <source> <mission.MIS> <interiors.bin> <interiors.png>
//
// <source> holds the mission's .ppl palette, ints/ (.dig, .dml, .dis),
// itex/ and dtex/ (bitmaps) and bsvol/ (.dil). Broadside's are in data/tribes/interiors-source.
// Force-field doors read scripts/moveable.cs from TRIBES_EXTRACT (default T:/trorbs/extract).
import { readFileSync, readdirSync } from 'node:fs';
import { readDig } from './dig.mjs';
import { readDil } from './dil.mjs';
import { readMission } from '../mission.mjs';
import {
	bitmapReader,
	readPalettes,
	writeModels,
	writeRgbPng,
	writeTextureSheet
} from './sheet.mjs';
import { forceFieldModels, SHAPES } from './shapes.mjs';
import { EXTRACT } from './turretpose.mjs';
const [, , S, misFile, outBin, outPng] = process.argv;
const { root: mission } = readMission(misFile);
function findPalette(node) {
	if (node.kind === 'SimPalette') return node.fields.fileName;
	for (const child of node.children) {
		const file = findPalette(child);
		if (file) return file;
	}
}
const palette = findPalette(mission);
if (!palette) throw new Error(`No SimPalette in ${misFile}`);
const texFiles = Object.fromEntries(
	['itex', 'dtex'].flatMap((d) =>
		readdirSync(`${S}/${d}`).map((f) => [f.toLowerCase(), `${d}/${f}`])
	)
);
const bmp = bitmapReader(
	(name) => {
		if (!texFiles[name]) throw new Error(`Missing bitmap ${name} in ${S}/itex or dtex`);
		return `${S}/${texFiles[name]}`;
	},
	readPalettes(`${S}/${palette}`)
);

/** The filenames of a serialized TS::MaterialList's first detail level (records are 48 bytes in v2, 60 in v3 and 64 in v4). */
function materialNames(data) {
	const classLength = data.readUInt16LE(8);
	const header = 10 + classLength + (classLength & 1);
	if (
		data.toString('latin1', 10, 10 + classLength) !== 'TS::MaterialList' ||
		![2, 3, 4].includes(data.readUInt32LE(header))
	)
		throw new Error('Unsupported interior material list');
	const count = data.readUInt32LE(header + 8);
	return Array.from({ length: count }, (_, index) => {
		const offset = header + 12 + { 2: 48, 3: 60, 4: 64 }[data.readUInt32LE(header)] * index + 16;
		// Bytes after the NUL may still hold part of a previous filename.
		return data.toString('latin1', offset, offset + 32).split('\0', 1)[0];
	});
}

const mis = readFileSync(misFile, 'latin1');
const placements = [...mis.matchAll(/instant InteriorShape(?: "[^"]*")? \{([^{}]*)\}/g)].map(
	(m) => {
		const file = /fileName = "([^"]+)"/.exec(m[1])[1];
		const pos = /position = "([^"]+)"/.exec(m[1])[1].split(' ').map(Number);
		const rot = /rotation = "([^"]+)"/.exec(m[1])[1].split(' ').map(Number);
		return {
			model: file.replace(/(?:\.\d+)?\.dis$/i, ''),
			pos,
			rot: rot[2],
			...(rot[0] || rot[1] ? { tilt: [rot[0], rot[1]] } : {}),
			inst: +(/\.(\d+)\.dis$/i.exec(file)?.[1] ?? 0)
		};
	}
);
const lods = {};
const LM_W = 512;
const lmBlocks = [];
const lmOffset = {};
let lmHeight = 0;
const layerOf = new Map();
const texList = [];
const floats = [];
const indices = [];
const models = {};
for (const name of [...new Set(placements.map((x) => x.model))]) {
	const dir = readdirSync(`${S}/ints`);
	const digName = dir.find(
		(f) => f.toLowerCase() === `${name}-${lods[name] ?? '00'}.dig`.toLowerCase()
	);
	const dmlName = dir.find((f) => f.toLowerCase() === `${name}.dml`.toLowerCase());
	const d = readDig(`${S}/ints/${digName}`);
	const mats = materialNames(readFileSync(`${S}/ints/${dmlName}`)).map((m) => m.toLowerCase());
	const lod = lods[name] ?? '00';
	const insts = [...new Set(placements.filter((x) => x.model === name).map((x) => x.inst))];
	const bsDir = readdirSync(`${S}/bsvol`);
	const dils = Object.fromEntries(
		insts.map((k) => {
			const fn = bsDir.find((x) => x.toLowerCase() === `${name}-${lod}0-${k}.dil`.toLowerCase());
			return [k, fn ? readDil(`${S}/bsvol/${fn}`).maps : null];
		})
	);
	const layout = dils[insts[0]];
	let spot = null;
	if (layout) {
		// Shelf-pack each map with a one-pixel border, into a block LM_W wide.
		let x = 0,
			y = 0,
			row = 0;
		spot = layout.map((m) => {
			const w = m.w + 2,
				h = m.h + 2;
			if (x + w > LM_W) {
				x = 0;
				y += row;
				row = 0;
			}
			const at = [x, y];
			x += w;
			row = Math.max(row, h);
			return at;
		});
		const blockH = y + row;
		for (const k of insts) {
			lmBlocks.push({ model: name, inst: k, y: lmHeight, maps: dils[k], spot });
			lmOffset[`${name}#${k}`] = lmHeight;
			lmHeight += blockH;
		}
	}
	let lit = -1;
	const first = floats.length / 12,
		firstIndex = indices.length;
	for (const s of d.surfaces) {
		if (s.flags & 0x40) lit++;
		if (s.material === 255 || !mats[s.material]) continue;
		const map = layout && s.flags & 0x40 ? layout[lit] : null;
		const mapAt = map ? spot[lit] : null;
		const tex = mats[s.material];
		if (!layerOf.has(tex)) {
			layerOf.set(tex, texList.length);
			texList.push(tex);
		}
		const { w, h } = bmp(tex);
		const [nx, ny, nz] = d.planes[s.plane];
		const base = floats.length / 12 - first;
		for (let k = 0; k < s.numVerts; k++) {
			const [pi, ti] = d.verts[s.vertIdx + k];
			const [x, y, z] = d.p3[pi];
			const [u, v] = d.p2[ti];
			const lu = map ? mapAt[0] + 1.5 + (u * (s.tsX + 1) + map.x) / 16 : -1;
			const lv = map ? mapAt[1] + 1.5 + (v * (s.tsY + 1) + map.y) / 16 : -1;
			floats.push(
				x,
				z,
				-y,
				(s.toX + u * (s.tsX + 1)) / w,
				(s.toY + v * (s.tsY + 1)) / h,
				layerOf.get(tex),
				nx,
				nz,
				-ny,
				-1,
				lu,
				lv
			);
		}
		for (let k = 1; k < s.numVerts - 1; k++) indices.push(base, base + k, base + k + 1);
	}
	models[name] = {
		vertex: first,
		vertices: floats.length / 12 - first,
		index: firstIndex,
		indices: indices.length - firstIndex
	};
	console.log(name, digName, models[name]);
}
const shapeByDatablock = new Map(
	Object.entries(SHAPES).map(([name, shape]) => [name.toLowerCase(), shape])
);
const triples = (value) => value.trim().split(/\s+/).map(Number);
function* shapeObjects(group, team = 'beagle') {
	if (group.kind === 'TeamGroup') team = group.name === 'team1' ? 'dsword' : 'beagle';
	for (const node of group.children) {
		if (/^(Turret|Sensor|StaticShape|Item|Moveable)$/.test(node.kind)) {
			yield { node, group, team };
		}
		yield* shapeObjects(node, team);
	}
}
const waypoints = (group) =>
	group.children
		.find(({ kind }) => kind === 'SimPath')
		?.children.filter(({ fields }) => /^PathMarker$/i.test(fields.dataBlock))
		.map(({ fields }) => [triples(fields.position), triples(fields.rotation)]);
let moveableScript;
function forceFieldDoor(group, fields) {
	const path = waypoints(group);
	if (!path || path.length < 2) {
		console.warn(
			`Force-field door ${fields.name || fields.dataBlock} has no sibling path; exporting it closed`
		);
		return;
	}
	moveableScript ??= readFileSync(`${EXTRACT}/scripts/moveable.cs`, 'latin1');
	const definitions = [...moveableScript.matchAll(/MoveableData\s+(\w+)\s*\{([^}]+)\}/gi)];
	const definition = definitions.find(
		([, name]) => name.toLowerCase() === fields.dataBlock.toLowerCase()
	)?.[2];
	const speed = Number(/\bspeed\s*=\s*([\d.]+)/i.exec(definition)?.[1]);
	const radius = Number(/\btriggerRadius\s*=\s*([\d.]+)/i.exec(definition)?.[1]);
	if (!(speed > 0) || !Number.isFinite(radius)) {
		throw new Error(`Missing speed or triggerRadius for ${fields.dataBlock} in moveable.cs`);
	}
	const triggers = group.children
		.filter(({ kind, fields }) => kind === 'Trigger' && /^GroupTrigger$/i.test(fields.dataBlock))
		.map(({ fields }) => ({
			pos: triples(fields.position),
			rot: triples(fields.rotation),
			bounds: triples(fields.boundingBox),
			sphere: /^true$/i.test(fields.isSphere)
		}));
	return {
		path,
		speed,
		radius: fields.triggerOpen && !fields.triggerTrigger ? 0 : radius,
		triggers
	};
}
for (const { node, group, team } of shapeObjects(mission)) {
	const { fields } = node;
	const shape = shapeByDatablock.get(fields.dataBlock?.toLowerCase());
	if (!shape) continue;
	const door =
		node.kind === 'Moveable' && forceFieldModels.has(shape)
			? forceFieldDoor(group, fields)
			: undefined;
	// Stock elevators start at path point zero on mission load.
	const start =
		node.kind !== 'Moveable'
			? undefined
			: shape.startsWith('elevator_')
				? waypoints(group)?.[0]
				: shape === 'door_4x4_diagonal'
					? waypoints(group)?.at(-1)
					: undefined;
	const [pos, rot] = door?.path.at(-1) ??
		start ?? [triples(fields.position), triples(fields.rotation)];
	placements.push({
		model: shape === 'flag' ? `flag-${team}` : shape,
		pos,
		rot: rot[2],
		...(rot[0] || rot[1] ? { tilt: [rot[0], rot[1]] } : {}),
		...(/^true$/i.test(fields.rotates) ? { spin: true } : {}),
		...(door ? { door } : {})
	});
}
for (const pl of placements)
	if (`${pl.model}#${pl.inst}` in lmOffset) pl.light = lmOffset[`${pl.model}#${pl.inst}`];
writeModels(
	outBin,
	{
		// The world palette its shapes are coloured with: static/images/tribes/base/shapes/<palette>.png.
		palette: palette.replace(/\.ppl$/i, '').toLowerCase(),
		models,
		placements,
		lightmapSize: [LM_W, lmHeight]
	},
	floats,
	indices
);

writeTextureSheet(outPng, texList, bmp);
{
	const W = LM_W,
		H = Math.max(1, lmHeight);
	const raw = Buffer.alloc((W * 3 + 1) * H);
	for (const blk of lmBlocks)
		blk.maps.forEach((m, i) => {
			const [ax, ay] = blk.spot[i];
			for (let y = 0; y < m.h + 2; y++)
				for (let x = 0; x < m.w + 2; x++) {
					const sx = Math.min(m.w - 1, Math.max(0, x - 1)),
						sy = Math.min(m.h - 1, Math.max(0, y - 1));
					const c = m.px[sy * m.w + sx];
					const o = (blk.y + ay + y) * (W * 3 + 1) + 1 + (ax + x) * 3;
					raw[o] = ((c >> 8) & 15) * 17;
					raw[o + 1] = ((c >> 4) & 15) * 17;
					raw[o + 2] = (c & 15) * 17;
				}
		});
	const lmPng = outPng.replace(/interiors\.png$/, 'lightmaps.png');
	writeRgbPng(lmPng, W, H, raw);
	console.log(
		'lightmaps',
		lmPng,
		W,
		H,
		lmBlocks.map((b) => b.model + '#' + b.inst + '@' + b.y).join(' ')
	);
}
console.log(
	'textures',
	texList.length,
	'sizes',
	texList
		.map((n) => {
			const t = bmp(n);
			return t.w + 'x' + t.h;
		})
		.join(' ')
);
console.log('placements', placements);
