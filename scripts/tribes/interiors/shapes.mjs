// The game's shapes (.DTS): stations, turrets, generators, flags, armors and the rest. Built once
// for every map by scripts/tribes/export-shapes.mjs.
import { readDts } from './dts.mjs';
import { EXTRACT, sample, trackMap, worlds } from './turretpose.mjs';

/** Mission datablocks and the shape each places. */
export const SHAPES = {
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
export const forceFieldModels = new Set([
	'forcefield',
	...forceFields.map((size) => `forcefield_${size}`)
]);

/** Every shape a map can place, plus the team flags and the three armors in both team skins. */
export const ALL_SHAPES = [
	...new Set(Object.values(SHAPES).filter((x) => x !== 'flag')),
	'flag-beagle',
	'flag-dsword',
	...['harmor', 'larmor', 'marmor'].flatMap((armor) => [`${armor}-beagle`, `${armor}-dsword`])
];

// Turrets rest at the end of their power-up; the radar dish and solar light loop their power sequence.
const ARMOR_MOVES = [
	'root',
	'run',
	'runback',
	'side left',
	'jet',
	'fall',
	'landing',
	'jump run',
	'die back',
	'die blown back'
];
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
	harmor: { moves: ARMOR_MOVES },
	larmor: { moves: ARMOR_MOVES },
	marmor: { moves: ARMOR_MOVES }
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

/**
 * Builds shapes into one vertex and index list with their texture layers, in the format the map
 * interiors use. `bmp(name)` returns a bitmap's size and flags.
 */
export function buildShapes(names, bmp) {
	const layerOf = new Map();
	// Shape texture layers the game draws unshaded (material flag 0x100): lamps, displays, blinkers.
	const glows = new Set();
	const texList = [];
	const floats = [];
	const indices = [];
	const models = {};
	const shapeData = {};
	const animatedLayers = new Map();
	for (const name of names) {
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
			if (!first || mats.some((m) => !d.materials[m]?.file) || /_blink\d\.bmp$/i.test(first))
				return;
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
								if (!(bmp(frame).flags & 0x10))
									throw new Error(`Expected additive bitmap: ${frame}`);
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
					cfg.moves
						// The medium armor has no fall.
						.filter((n) => seqIdx(n) >= 0)
						.map((n) => [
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
		console.log(
			name,
			models[name],
			'nodes',
			d.nodes.length,
			'anim tracks',
			anim?.tracks.length ?? 0
		);
	}
	return {
		models,
		shapes: shapeData,
		floats,
		indices,
		texList,
		blinks: ['blue', 'red', 'grn']
			.map((c) => layerOf.get(c + '_blink0.bmp'))
			.filter((x) => x != null),
		glows: [...glows].sort((a, b) => a - b)
	};
}
