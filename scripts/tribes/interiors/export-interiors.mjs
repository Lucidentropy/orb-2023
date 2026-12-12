// Builds a map's interiors file (bases, pads, stations, turrets and their placements), textures and
// lightmaps from the game's files.
//
//   node scripts/tribes/interiors/export-interiors.mjs <source> <mission.MIS> <interiors.bin> <interiors.png>
//
// <source> holds the mission's .ppl palette, ints/ (.dig, .dml, .dis),
// itex/ and dtex/ (bitmaps) and bsvol/ (.dil). Broadside's are in data/tribes/interiors-source.
// Shapes (.DTS) are read from the extracted install, TRIBES_EXTRACT (default T:/trorbs/extract).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { readDig } from './dig.mjs';
import { readDil } from './dil.mjs';
import { readMission } from '../mission.mjs';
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
const p = readFileSync(`${S}/${palette}`);
const pals = {};
for (let k = 0, o = 52; k < p.readUInt32LE(4); k++, o += 1032)
	pals[p.readInt32LE(o + 1024)] = p.slice(o, o + 1024);
import { readDts } from './dts.mjs';
import { sample, trackMap, worlds } from './turretpose.mjs';
const texFiles = Object.fromEntries(
	['itex', 'dtex'].flatMap((d) =>
		readdirSync(`${S}/${d}`).map((f) => [f.toLowerCase(), `${d}/${f}`])
	)
);
const bmp = (name) => {
	if (name.startsWith('rgb:')) {
		const c = name.slice(4).split(',').map(Number);
		return { w: 1, h: 1, data: [0], pal: [...c, 255] };
	}
	if (!texFiles[name]) throw new Error(`Missing bitmap ${name} in ${S}/itex or dtex`);
	const b = readFileSync(`${S}/${texFiles[name]}`);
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
// Shape texture layers the game draws unshaded (material flag 0x100): lamps, displays, blinkers.
const glows = new Set();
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
const SHAPES = {
	PlasmaTurret: 'hellfiregun',
	MortarTurret: 'mortar_turret',
	PulseSensor: 'radar',
	MediumPulseSensor: 'sensor_pulse_med',
	DeployablePulseSensor: 'radar_small',
	FlagStand: 'flagstand',
	DoorDiagonal: 'door_4x4_diagonal',
	ELFTurret: 'chainturret',
	SolarPanel: 'solar_med',
	flag: 'flag',
	Generator: 'generator',
	PortGenerator: 'generator_p',
	AmmoStation: 'ammounit',
	InventoryStation: 'inventory_sta',
	CommandStation: 'cmdpnl',
	IndoorTurret: 'indoorgun',
	VOnePanel: 'dsply_v1',
	VTwoPanel: 'dsply_v2',
	HOnePanel: 'dsply_h1',
	HTwoPanel: 'dsply_h2',
	BluePanel: 'panel_blue',
	VerticalPanelB: 'panel_vertical',
	VerticalPanel: 'teleport_vertical',
	SquarePanel: 'teleport_square',
	TowerSwitch: 'tower',
	YellowPanel: 'panel_yellow',
	RepairPack: 'armorpack',
	RepairKit: 'armorkit',
	RepairPatch: 'armorpatch',
	EnergyPack: 'jetpack',
	Grenade: 'grenade',
	Cactus1: 'cactus1',
	Cactus2: 'cactus2',
	Cactus3: 'cactus3',
	PlantTwo: 'plant2',
	elevator6x5: 'elevator_6x5',
	elevator8x4: 'elevator_8x4',
	elevator6x6: 'elevator_6x6',
	elevator9x9: 'elevator_9x9',
	RocketTurret: 'missileturret',
	VehicleStation: 'vehi_pur_pnl',
	VehiclePad: 'vehi_pur_poles'
};
const forceFields = ['3x4', '4x8', '4x14', '4x17', '5x5'];
SHAPES.ForceField = SHAPES.DoorForceField = 'forcefield';
for (const size of forceFields) SHAPES[`DoorForceField${size}`] = `forcefield_${size}`;
const forceFieldModels = new Set([
	'forcefield',
	...forceFields.map((size) => `forcefield_${size}`)
]);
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
// Turrets rest at the end of their power-up; the radar dish and solar light loop their power sequence.
const ANIM = {
	hellfiregun: { engage: { tip: 'topmuzzle 25', base: 'dummy turret 25' } },
	mortar_turret: { engage: { tip: 'kill 25', base: 'tail 25' } },
	indoorgun: { engage: { tip: 'muzzle 25', base: 'dummy turret 25' } },
	generator: { loop: 'power' },
	dsply_v1: { frames: 'power' },
	dsply_v2: { frames: 'power' },
	dsply_h2: { frames: 'power' },
	radar: { loop: 'power' },
	sensor_pulse_med: { loop: 'power' },
	radar_small: { rest: 'deploy', loop: 'power' },
	solar_med: { loop: 'power' },
	inventory_sta: { moves: ['activate', 'use'] },
	ammounit: { moves: ['activate', 'use'] },
	harmor: { moves: ['root', 'run', 'runback', 'side left', 'jet', 'fall', 'landing', 'jump run'] }
};
const packKeys = (keys) =>
	keys.map((k) => [
		+k.t.toFixed(4),
		...k.rot.map((x) => +x.toFixed(5)),
		...k.pos.map((x) => +x.toFixed(4))
	]);
const packTracks = (map) => [...map].map(([node, keys]) => ({ node, keys: packKeys(keys) }));
// Turn and elevate positions for aiming: barrel yaw at turn 0, which way turn goes, pitch per elevate step.
function engageData(d, { tip, base }) {
	const node = (n) => d.nodes.findIndex((x) => d.names[x.name] === n);
	const [ti, bi] = [node(tip), node(base)];
	const power = trackMap(d, 'power'),
		turn = trackMap(d, 'turn'),
		elev = trackMap(d, 'elevate');
	const dir = (t, e) => {
		const w = worlds(d, [
			[power, 1],
			[turn, t],
			[elev, e]
		]);
		return w[ti].pos.map((x, k) => x - w[bi].pos[k]);
	};
	const STEPS = 40;
	const flat = [...Array(STEPS + 1)].map((_, k) => dir(0, k / STEPS));
	const widest = flat.reduce((a, b) => (Math.hypot(b[0], b[1]) > Math.hypot(a[0], a[1]) ? b : a));
	const yaw = (v) => Math.atan2(v[1], v[0]);
	const yaw0 = yaw(widest);
	const e = flat.indexOf(widest) / STEPS;
	const q = yaw(dir(0.25, e)) - yaw0;
	const sign = Math.sin(q) > 0 ? 1 : -1;
	const fx = Math.cos(yaw0),
		fy = Math.sin(yaw0);
	const pitches = flat.map((v) => +Math.atan2(v[2], v[0] * fx + v[1] * fy).toFixed(4));
	const rest = worlds(d, []);
	const pivot = rest[node('dummy turret 25')].pos.map((x) => +x.toFixed(3));
	// Turn and elevate positions whose transforms match the default pose.
	const closest = (map) => {
		const [n, keys] = [...map][0];
		const def = d.transforms[d.nodes[n].transform].rot;
		let best = 0,
			bestDot = -1;
		for (const k of keys) {
			const dot = Math.abs(k.rot.reduce((a, x, i) => a + x * def[i], 0));
			if (dot > bestDot) {
				bestDot = dot;
				best = k.t;
			}
		}
		return +best.toFixed(4);
	};
	// Check: aim at a few yaws and see where the barrel ends up.
	for (const want of [0.3, 1.9, -2.4]) {
		const t = (((((want - yaw0) * sign) / (2 * Math.PI)) % 1) + 1) % 1;
		console.log('  aim', want, '->', yaw(dir(t, e)).toFixed(2));
	}
	return {
		power: {
			duration: d.sequences.find((q) => d.names[q.name] === 'power').duration,
			tracks: packTracks(power)
		},
		turn: packTracks(turn),
		elevate: packTracks(elev),
		yaw0: +yaw0.toFixed(4),
		sign,
		pitches,
		pivot,
		restTurn: closest(turn),
		restElev: closest(elev)
	};
}
const tracks = (d, seq) =>
	d.nodes
		.map((n, i) => {
			const sub = [...Array(n.nSub)]
				.map((_, k) => d.subs[n.firstSub + k])
				.find((u) => u.seq === seq);
			if (!sub) return null;
			const keys = d.keys.slice(sub.first, sub.first + sub.n).map((k) => {
				const t = d.transforms[k.key];
				return [
					+k.pos.toFixed(4),
					...t.rot.map((x) => +x.toFixed(5)),
					...t.pos.map((x) => +x.toFixed(4))
				];
			});
			return { node: i, keys };
		})
		.filter(Boolean);
const shapeData = {};
const animatedLayers = new Map();
const placedModels = new Set(placements.map(({ model }) => model));
for (const name of new Set([
	...Object.values(SHAPES).filter((x) => placedModels.has(x)),
	...['flag-beagle', 'flag-dsword'].filter((x) => placedModels.has(x)),
	'harmor-beagle',
	'harmor-dsword'
])) {
	const [file, skin] = name.split('-');
	const d = readDts(`${EXTRACT}/${file}.DTS`);
	const forceField = forceFieldModels.has(file);
	const seqIdx = (n) => d.sequences.findIndex((q) => d.names[q.name] === n);
	const rest = d.nodes.map((n) => {
		const t = d.transforms[n.transform] ?? { rot: [0, 0, 0, 1], pos: [0, 0, 0] };
		return { rot: t.rot, pos: t.pos };
	});
	const cfg = ANIM[file] ?? {};
	if (cfg.rest) {
		for (const [node, keys] of trackMap(d, cfg.rest)) rest[node] = sample(keys, 1);
	}
	let anim = null;
	if (cfg.loop) {
		const q = d.sequences[seqIdx(cfg.loop)];
		anim = { duration: q.duration, tracks: tracks(d, seqIdx(cfg.loop)) };
	}
	const keep = new Set([d.details[0].root]);
	for (let grew = true; grew; ) {
		grew = false;
		d.nodes.forEach((n, i) => {
			if (!keep.has(i) && keep.has(n.parent)) {
				keep.add(i);
				grew = true;
			}
		});
	}
	let frames = null;
	// Texture tracks no node or object owns swap a material through its frames, such as a
	// generator's glow bar. Blinkers are left to the shared blink cycle.
	const owned = new Set();
	for (const x of [...d.nodes, ...d.objects])
		for (let k = 0; k < x.nSub; k++) owned.add(x.firstSub + k);
	const loops = new Set(['power', 'ambient'].map(seqIdx).filter((q) => q >= 0));
	const lightTracks = new Map();
	d.subs.forEach((sub, i) => {
		if (cfg.frames || owned.has(i) || !loops.has(sub.seq)) return;
		const ks = d.keys.slice(sub.first, sub.first + sub.n);
		const mats = ks.map((k) => k.key);
		const first = d.materials[mats[0]]?.file;
		if (!first || mats.some((m) => !d.materials[m]?.file) || /_blink\d\.bmp$/i.test(first)) return;
		lightTracks.set(mats[0], {
			duration: d.sequences[sub.seq].duration,
			at: ks.map((k) => +k.pos.toFixed(4)),
			mats
		});
	});
	const lights = [];
	if (cfg.frames || forceField) {
		const sq = seqIdx(forceField ? 'ambient' : cfg.frames);
		const sub = d.subs.find((x) => x.seq === sq);
		const ks = d.keys.slice(sub.first, sub.first + sub.n);
		frames = {
			duration: d.sequences[sq].duration,
			at: ks.map((k) => +k.pos.toFixed(4)),
			shift: ks.map((k) => k.key)
		};
	}
	const first = floats.length / 12,
		firstIndex = indices.length;
	const shown = d.objects.filter(
		(o) =>
			!(
				o.flags & 1 ||
				o.mesh < 0 ||
				!keep.has(o.node) ||
				/^(hulk|debris|collision)/.test(d.names[o.name])
			)
	);
	const isCloth = (o) => d.meshes[o.mesh].frameVerts?.length > 1 && o.nSub > 0;
	const clothObjs = shown.filter(isCloth);
	const passes = [{ objs: shown.filter((o) => !isCloth(o)), frame: null }];
	let cloth = null;
	if (clothObjs.length) {
		const sub = d.subs[clothObjs[0].firstSub];
		const ks = d.keys.slice(sub.first, sub.first + sub.n);
		cloth = { duration: d.sequences[sub.seq].duration, frames: ks.length };
		for (const k of ks) passes.push({ objs: clothObjs, frame: k.key });
	}
	for (const { objs, frame } of passes) {
		if (frame !== null && cloth.at === undefined) cloth.at = indices.length - firstIndex;
		for (const o of objs) {
			const m = d.meshes[o.mesh];
			const verts = frame === null ? m.verts : m.frameVerts[frame];
			for (const face of m.faces) {
				const mat = d.materials[face.mat];
				const tex = mat.file
					? skin
						? mat.file.toLowerCase().replace(/^base\./, skin + '.')
						: mat.file.toLowerCase()
					: 'rgb:' + mat.rgb.join(',');
				let layer = layerOf.get(tex);
				const track = forceField ? undefined : lightTracks.get(face.mat);
				if (track) {
					const run = [...new Set(track.mats)].map((m) => d.materials[m].file.toLowerCase());
					const key = run.join('|');
					layer = animatedLayers.get(key);
					if (layer === undefined) {
						layer = texList.length;
						animatedLayers.set(key, layer);
						texList.push(...run);
					}
					if (!lights.some((light) => light.first === layer))
						lights.push({
							first: layer,
							last: layer + run.length - 1,
							duration: track.duration,
							at: track.at,
							shift: track.mats.map((m) => run.indexOf(d.materials[m].file.toLowerCase()))
						});
					layer += run.indexOf(tex);
				} else if (forceField) {
					// A repeated key reuses the first frame. Keep the texture layers contiguous.
					const run = Array.from({ length: 1 + Math.max(...frames.shift) }, (_, k) =>
						d.materials[face.mat + k].file.toLowerCase()
					);
					const key = run.join('|');
					layer = animatedLayers.get(key);
					if (layer === undefined) {
						for (const frame of run) {
							if (!(bmp(frame).flags & 0x10)) throw new Error(`Expected additive bitmap: ${frame}`);
						}
						layer = texList.length;
						animatedLayers.set(key, layer);
						texList.push(...run);
					}
				} else if (layer === undefined) {
					const run = /_blink0\.bmp$/.test(tex)
						? [0, 1, 2, 3, 4].map((k) => tex.replace('0.bmp', k + '.bmp'))
						: frames
							? frames.shift.map((k) => d.materials[face.mat + k].file.toLowerCase())
							: [tex];
					for (const t of run) {
						layerOf.set(t, texList.length);
						texList.push(t);
					}
					layer = layerOf.get(tex);
				}
				if (!forceField && mat.file && (mat.flags & 0xf00) === 0x100) glows.add(layer);
				const P = [0, 2, 4].map((k) => verts[face.v[k]].map((x, c) => x + o.offset[c]));
				const e1 = P[1].map((x, k) => x - P[0][k]),
					e2 = P[2].map((x, k) => x - P[0][k]);
				const n = [
					e1[1] * e2[2] - e1[2] * e2[1],
					e1[2] * e2[0] - e1[0] * e2[2],
					e1[0] * e2[1] - e1[1] * e2[0]
				];
				const l = Math.hypot(...n) || 1;
				const base = floats.length / 12 - first;
				[0, 2, 4].forEach((k, c) => {
					const uv = m.tex[face.v[k + 1]] ?? [0, 0];
					floats.push(...P[c], uv[0], uv[1], layer, n[0] / l, n[1] / l, n[2] / l, o.node, -1, -1);
				});
				indices.push(base, base + 1, base + 2);
			}
		}
	}
	if (cloth) cloth.count = (indices.length - firstIndex - cloth.at) / cloth.frames;
	models[name] = {
		vertex: first,
		vertices: floats.length / 12 - first,
		index: firstIndex,
		indices: indices.length - firstIndex
	};
	const used = Math.max(...keep) + 1;
	const moves = cfg.moves
		? Object.fromEntries(
				cfg.moves.map((n) => [
					n,
					{
						duration: d.sequences[seqIdx(n)].duration,
						tracks: tracks(d, seqIdx(n)).filter((x) => x.node < used)
					}
				])
			)
		: undefined;
	shapeData[name] = {
		moves,
		cloth,
		nodes: d.nodes.slice(0, used).map((n, i) => ({
			parent: n.parent,
			rot: rest[i].rot.map((x) => +x.toFixed(5)),
			pos: rest[i].pos.map((x) => +x.toFixed(4))
		})),
		anim,
		engage: cfg.engage ? engageData(d, cfg.engage) : null,
		...(forceField ? { additive: true, bounds: d.bounds } : {}),
		...(lights.length ? { lights } : {}),
		frames
	};
	console.log(name, models[name], 'nodes', d.nodes.length, 'anim tracks', anim?.tracks.length ?? 0);
}
for (const pl of placements)
	if (`${pl.model}#${pl.inst}` in lmOffset) pl.light = lmOffset[`${pl.model}#${pl.inst}`];
const meta = Buffer.from(
	JSON.stringify({
		models,
		shapes: shapeData,
		placements,
		lightmapSize: [LM_W, lmHeight],
		blinks: ['blue', 'red', 'grn']
			.map((c) => layerOf.get(c + '_blink0.bmp'))
			.filter((x) => x != null),
		glows: [...glows].sort((a, b) => a - b)
	})
);
const head = Buffer.alloc(4);
head.writeUInt32LE(meta.length);
const pad = Buffer.alloc((4 - ((4 + meta.length) % 4)) % 4, 32);
const fl = Buffer.from(new Float32Array(floats).buffer);
const ix = Buffer.from(new Uint32Array(indices).buffer);
writeFileSync(outBin, Buffer.concat([head, meta, pad, fl, ix]));

const T = 64,
	cols = 8,
	rows = Math.ceil(texList.length / cols);
const W = cols * T,
	H = rows * T;
const raw = Buffer.alloc((W * 3 + 1) * H);
texList.forEach((name, k) => {
	const t = bmp(name);
	for (let y = 0; y < T; y++)
		for (let x = 0; x < T; x++) {
			const sx = Math.floor((x * t.w) / T),
				sy = Math.floor((y * t.h) / T);
			const c = t.data[sy * t.w + sx] * 4;
			raw.set(
				[t.pal[c], t.pal[c + 1], t.pal[c + 2]],
				(Math.floor(k / cols) * T + y) * (W * 3 + 1) + 1 + ((k % cols) * T + x) * 3
			);
		}
});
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
	outPng,
	Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', ih),
		chunk('IDAT', deflateSync(raw, { level: 9 })),
		chunk('IEND', Buffer.alloc(0))
	])
);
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
	const ih2 = Buffer.alloc(13);
	ih2.writeUInt32BE(W);
	ih2.writeUInt32BE(H, 4);
	ih2[8] = 8;
	ih2[9] = 2;
	const lmPng = outPng.replace(/interiors\.png$/, 'lightmaps.png');
	writeFileSync(
		lmPng,
		Buffer.concat([
			Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
			chunk('IHDR', ih2),
			chunk('IDAT', deflateSync(raw, { level: 9 })),
			chunk('IEND', Buffer.alloc(0))
		])
	);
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
