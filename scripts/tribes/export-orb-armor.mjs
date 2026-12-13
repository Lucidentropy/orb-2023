// Exports the light and heavy armors at full detail in Orb's clan skins (base/skins/OrbSkins.vol),
// with any gear bolted onto them baked onto the armor's nodes.
//
//   node scripts/tribes/vol.mjs T:/trorbs/base/skins/OrbSkins.vol "." data/tribes/orbskins
//   node scripts/tribes/export-orb-armor.mjs data/tribes/orbskins static/data/tribes/orb-armors.json static/images/tribes/orb-armors.png
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { readDts } from './read-dts.mjs';
import { png } from './png.mjs';
import { qrot, trackMap, worlds } from './interiors/turretpose.mjs';

const [, , skinDir, modelOut, skinOut] = process.argv;
const INSTALL = process.env.TRIBES_INSTALL ?? 'T:/trorbs';
const EXTRACT = `${INSTALL}/extract`;
const MOVES = ['run', 'jet', 'fall', 'side left', 'die head', 'die blown back', 'die back'];
/** Trail type 1 (the disc's, stretched by Annihilation's railgun round), drawn additively. */
const TRAIL = ['rtrail1', 'rtrail2', 'rtrail3', 'rtrail4', 'rtrail5', 'rtrail6'];
const LAYER = 256;

/**
 * Gear: shapes fixed to an armor node. Each is posed (`sequence` at its end), limited to the objects
 * matching `objects` if given, turned by `turn` ([axis, degrees] in order), scaled, then moved by
 * `offset`, all in the node's space.
 * The hand node points +y along the barrel; the armor faces +y with its right side on +x.
 */
const HEAVY_GEAR = [
	// Two laser rifles at five and seven o'clock around the gun hand, like railgun rails.
	...[150, 210].map((clock) => ({
		shape: 'sniper',
		node: 'dummy hand32',
		scale: 1,
		turn: [['y', clock]],
		offset: [
			Math.sin((clock * Math.PI) / 180) * 0.14,
			0.1,
			Math.cos((clock * Math.PI) / 180) * 0.14
		]
	})),
	// An energy pack lying along the barrel between the rails, its coils running into them.
	{
		shape: 'jetpack',
		node: 'dummy hand32',
		scale: 0.75,
		turn: [['x', -90]],
		offset: [0, 0.05, -0.12]
	},
	// A second set of its coils, a little further back along the rails.
	{
		shape: 'jetpack',
		objects: /^tube/,
		node: 'dummy hand32',
		scale: 0.75,
		turn: [['x', -90]],
		offset: [0, -0.03, -0.12]
	},
	// A shield pack on its back.
	{ shape: 'shieldpack', node: 'dummy midback32', scale: 1, turn: [], offset: [0, 0, 0] }
];

const LIGHT_GEAR = [
	{ shape: 'disc', node: 'dummy hand36', scale: 1, turn: [], offset: [0, 0, 0] },
	{ shape: 'jetpack', node: 'dummy midback36', scale: 1, turn: [], offset: [0, 0, 0] }
];

/**
 * `fire`: the gun's node, the shoulder that aims it, where across the barrel the shot leaves
 * ([x, z], or the barrel's middle if left out), and where a sparkle shows when it fires, if any.
 */
const ARMORS = [
	{
		name: 'light',
		shape: 'larmor',
		gear: LIGHT_GEAR,
		fire: { weapon: 'disc', node: 'dummy hand36', shoulder: 'rhumerus' },
		// Where its jet flame (`lflame`) leaves the jetpack, in the back node's space.
		jet: { node: 'dummy midback36', at: [0, -0.22, -0.32] }
	},
	{
		name: 'heavy',
		shape: 'harmor',
		gear: HEAVY_GEAR,
		// The shot leaves between the rails; the sparkle is at the front of the energy pack.
		fire: {
			weapon: 'rail',
			node: 'dummy hand32',
			shoulder: 'rhumerus',
			muzzle: [0, -0.12],
			spark: [0, 0.36, -0.12]
		}
	}
];

function volumeEntry(file, name) {
	const b = readFileSync(file);
	let p = b.readUInt32LE(4);
	const strings = b.subarray(p + 8, p + 8 + b.readUInt32LE(p + 4));
	p += 8 + strings.length;
	while (b.subarray(p, p + 4).toString('latin1') !== 'voli') p++;
	for (let i = p + 8; i < p + 8 + b.readUInt32LE(p + 4); i += 17) {
		const at = b.readUInt32LE(i + 4);
		if (strings.subarray(at, strings.indexOf(0, at)).toString('latin1') !== name) continue;
		const [offset, size] = [b.readUInt32LE(i + 8), b.readUInt32LE(i + 12)];
		return b.subarray(offset + 8, offset + 8 + size);
	}
	throw new Error(`${name} not in ${file}`);
}

function chunk(b, tag) {
	const at = b.indexOf(tag, 8, 'latin1');
	return b.subarray(at + 8, at + 8 + b.readUInt32LE(at + 4));
}

// Armor skins and these shapes' bitmaps all use palettes from the lush day palette file.
const ppl = volumeEntry(`${INSTALL}/base/lushWorld.vol`, 'lush.day.ppl');
const palettes = new Map();
for (let i = 0; i < ppl.readUInt32LE(4); i++) {
	const at = 52 + i * 1032;
	palettes.set(ppl.readUInt32LE(at + 1024), ppl.subarray(at, at + 1024));
}
const extracted = new Map(readdirSync(EXTRACT).map((f) => [f.toLowerCase(), `${EXTRACT}/${f}`]));

/** Every texture as one 256×256 layer, resampled to the nearest texel. */
const layers = [];
const layerOf = new Map();
function addLayer(key, read) {
	if (layerOf.has(key)) return layerOf.get(key);
	const rgba = Buffer.alloc(LAYER * LAYER * 4);
	const { w, h, at } = read();
	for (let y = 0; y < LAYER; y++)
		for (let x = 0; x < LAYER; x++)
			at(Math.floor((x * w) / LAYER), Math.floor((y * h) / LAYER)).copy(rgba, (y * LAYER + x) * 4);
	layerOf.set(key, layers.length);
	layers.push(rgba);
	return layers.length - 1;
}
function bitmap(file) {
	const b = readFileSync(file);
	const head = chunk(b, 'head');
	const [w, h] = [head.readUInt32LE(4), head.readUInt32LE(8)];
	const stride = (w + 3) & ~3;
	const id = chunk(b, 'PiDX').readUInt32LE(0);
	const colors = palettes.get(id);
	if (!colors) throw new Error(`Palette ${id} for ${file} is not in lush.day.ppl`);
	const pixels = chunk(b, 'data');
	return {
		w,
		h,
		at: (x, y) => {
			const i = pixels[y * stride + x];
			return Buffer.from([colors[i * 4], colors[i * 4 + 1], colors[i * 4 + 2], 255]);
		}
	};
}
/** Numbered bitmaps (PULSE00.BMP, PULSE01.BMP…) are frames of one animated texture, listed as layers. */
const cycles = new Map();
function materialLayer(material, all = []) {
	const frame = /^(.*?)(\d\d)\.bmp$/i.exec(material.file ?? '');
	if (frame) {
		const prefix = frame[1].toLowerCase();
		const frames = all
			.map((m) => m.file ?? '')
			.filter((file) => new RegExp(`^${prefix}\\d\\d\\.bmp$`, 'i').test(file))
			.sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
		if (frames.length > 1 && !cycles.has(prefix))
			cycles.set(
				prefix,
				frames.map((file) => materialLayer({ file }))
			);
	}
	return frameLayer(material);
}
function frameLayer(material) {
	if (!material.file) {
		const color = Buffer.from([...material.rgb, 255]);
		return addLayer(`rgb:${material.rgb}`, () => ({ w: 1, h: 1, at: () => color }));
	}
	const name = material.file.toLowerCase();
	return addLayer(name, () => bitmap(extracted.get(name) ?? `${EXTRACT}/${material.file}`));
}

const round = (x, n = 4) => +x.toFixed(n);
const normalOf = (P) => {
	const e1 = P[1].map((x, k) => x - P[0][k]);
	const e2 = P[2].map((x, k) => x - P[0][k]);
	const n = [
		e1[1] * e2[2] - e1[2] * e2[1],
		e1[2] * e2[0] - e1[0] * e2[2],
		e1[0] * e2[1] - e1[1] * e2[0]
	];
	const l = Math.hypot(...n) || 1;
	return n.map((x) => x / l);
};

/** The objects of a shape's highest detail that are drawn, skipping hidden, debris and collision ones. */
function shownObjects(d) {
	const keep = new Set([d.details[0].root]);
	for (let grew = true; grew; ) {
		grew = false;
		d.nodes.forEach((n, i) => {
			if (!keep.has(i) && keep.has(n.parent)) grew = keep.add(i) && true;
		});
	}
	return d.objects.filter(
		(o) =>
			!(o.flags & 1) &&
			o.mesh >= 0 &&
			keep.has(o.node) &&
			!/^(hulk|debris|collision|bounds)/.test(d.names[o.name])
	);
}

function push(vertices, P, uvs, layer, node) {
	const n = normalOf(P);
	P.forEach((p, c) => {
		vertices.push(...p.map((x) => round(x)), ...uvs[c].map((x) => round(x, 5)), layer);
		vertices.push(...n.map((x) => round(x, 3)), node);
	});
}

const turnBy = ([axis, deg], p) => {
	const a = (deg * Math.PI) / 180;
	const [c, s] = [Math.cos(a), Math.sin(a)];
	const [x, y, z] = p;
	if (axis === 'x') return [x, c * y - s * z, s * y + c * z];
	if (axis === 'y') return [c * x + s * z, y, -s * x + c * z];
	return [c * x - s * y, s * x + c * y, z];
};

/** Where a shot leaves the gun, in the gun hand's space: past the end of the longest gear on that node. */
function fireFrom(armor, { weapon, node, shoulder, muzzle, spark }) {
	let reach = 0;
	const tips = [];
	for (const a of ARMORS.flatMap((x) => x.gear).filter((g) => g.node === node && !g.objects)) {
		const d = readDts(`${EXTRACT}/${a.shape}.DTS`);
		const pose = worlds(d, []);
		for (const o of shownObjects(d))
			for (const v of d.meshes[o.mesh].verts) {
				const w = pose[o.node];
				let p = qrot(
					w.rot,
					v.map((x, c) => x + o.offset[c])
				).map((x, c) => x + w.pos[c]);
				for (const turn of a.turn) p = turnBy(turn, p);
				p = p.map((x, c) => x * a.scale + a.offset[c]);
				reach = Math.max(reach, p[1]);
				tips.push(p);
			}
	}
	// Without a given point, the shot leaves from the middle of the barrel's last few centimetres.
	const end = tips.filter((p) => p[1] > reach - 0.05);
	const middle = (c) => end.reduce((sum, p) => sum + p[c], 0) / end.length;
	const [x, z] = muzzle ?? [middle(0), middle(2)];
	return {
		weapon,
		node: armor.nodes.findIndex((n) => armor.names[n.name] === node),
		shoulder: armor.nodes.findIndex((n) => armor.names[n.name].startsWith(shoulder)),
		muzzle: [round(x), round(reach), round(z)],
		...(spark && { spark: spark.map((v) => round(v)) })
	};
}

/**
 * How fast a planted foot passes back under the armor through the run, in metres a second at the
 * move's own speed: the speed the ground has to scroll at for the feet not to slide.
 */
function footSpeed(armor, vertices, duration) {
	const map = trackMap(armor, 'run');
	map.delete(0);
	const STEPS = 200;
	const poses = [...Array(STEPS + 1)].map((_, s) => worlds(armor, [[map, s / STEPS]]));
	const at = (s, v) => {
		const w = poses[s][vertices[v + 9]];
		return qrot(w.rot, vertices.slice(v, v + 3)).map((x, k) => x + w.pos[k]);
	};
	const lowest = poses.slice(0, STEPS).map((_, s) => {
		let best = { v: 0, z: Infinity };
		for (let v = 0; v < vertices.length; v += 10) {
			const z = at(s, v)[2];
			if (z < best.z) best = { v, z };
		}
		return best;
	});
	const floor = Math.min(...lowest.map((l) => l.z));
	const speeds = lowest
		.map((l, s) => ({ ...l, speed: ((at(s, l.v)[1] - at(s + 1, l.v)[1]) * STEPS) / duration }))
		.filter((l) => l.z < floor + 0.04)
		.map((l) => l.speed)
		.sort((a, b) => a - b);
	return round(speeds[Math.floor(speeds.length / 2)], 3);
}

/** A projectile shape: its solid triangles, and the glowing ones drawn as added light. */
function exportShot(shape) {
	const d = readDts(`${EXTRACT}/${shape}.DTS`);
	const pose = worlds(d, []);
	const solid = [];
	const glow = [];
	for (const o of shownObjects(d)) {
		const m = d.meshes[o.mesh];
		const w = pose[o.node];
		for (const face of m.faces) {
			const P = [0, 2, 4].map((k) =>
				qrot(
					w.rot,
					m.verts[face.v[k]].map((x, c) => x + o.offset[c])
				).map((x, c) => x + w.pos[c])
			);
			const uvs = [0, 2, 4].map((k) => m.tex[face.v[k + 1]] ?? [0, 0]);
			const material = d.materials[face.mat];
			// Material flag 0x2000 marks the translucent glow surfaces.
			push(material.flags & 0x2000 ? glow : solid, P, uvs, frameLayer(material), 0);
		}
	}
	return { solid, glow };
}

function exportArmor({ name, shape, gear, fire, jet }) {
	const armor = readDts(`${EXTRACT}/${shape}.DTS`);
	const skin = addLayer(`skin:${shape}`, () => bitmap(`${skinDir}/orb.${shape}.bmp`));
	const vertices = [];
	for (const o of shownObjects(armor)) {
		const m = armor.meshes[o.mesh];
		for (const face of m.faces) {
			const P = [0, 2, 4].map((k) => m.verts[face.v[k]].map((x, c) => x + o.offset[c]));
			const uvs = [0, 2, 4].map((k) => m.tex[face.v[k + 1]] ?? [0, 0]);
			const material = armor.materials[face.mat];
			const layer = /^base\./i.test(material.file) ? skin : materialLayer(material);
			push(vertices, P, uvs, layer, o.node);
		}
	}

	for (const a of gear) {
		const d = readDts(`${EXTRACT}/${a.shape}.DTS`);
		const node = armor.nodes.findIndex((n) => armor.names[n.name] === a.node);
		if (node < 0) throw new Error(`No ${shape} node ${a.node}`);
		const pose = worlds(d, a.sequence ? [[trackMap(d, a.sequence), 1]] : []);
		const seq = d.sequences.findIndex((q) => d.names[q.name] === a.sequence);
		for (const o of shownObjects(d)) {
			if (a.objects && !a.objects.test(d.names[o.name])) continue;
			const m = d.meshes[o.mesh];
			const w = pose[o.node];
			// Meshes animated frame by frame take the sequence's last frame.
			const sub = [...Array(o.nSub)]
				.map((_, k) => d.subs[o.firstSub + k])
				.find((u) => u.seq === seq);
			const verts = sub ? m.frameVerts[d.keys[sub.first + sub.n - 1].key] : m.verts;
			const place = (v) => {
				let p = qrot(
					w.rot,
					v.map((x, c) => x + o.offset[c])
				).map((x, c) => x + w.pos[c]);
				for (const t of a.turn) p = turnBy(t, p);
				return p.map((x, c) => x * a.scale + a.offset[c]);
			};
			for (const face of m.faces) {
				const P = [0, 2, 4].map((k) => place(verts[face.v[k]]));
				const uvs = [0, 2, 4].map((k) => m.tex[face.v[k + 1]] ?? [0, 0]);
				push(vertices, P, uvs, materialLayer(d.materials[face.mat], d.materials), node);
			}
		}
	}

	const nodes = armor.nodes.map((n) => {
		const t = armor.transforms[n.transform] ?? { rot: [0, 0, 0, 1], pos: [0, 0, 0] };
		return {
			parent: n.parent,
			rot: t.rot.map((x) => round(x, 5)),
			pos: t.pos.map((x) => round(x))
		};
	});
	const moves = {};
	for (const move of MOVES) {
		const seq = armor.sequences.findIndex((q) => armor.names[q.name] === move);
		const tracks = armor.nodes
			.map((n, node) => {
				const sub = [...Array(n.nSub)]
					.map((_, k) => armor.subs[n.firstSub + k])
					.find((u) => u.seq === seq);
				if (!sub) return null;
				const keys = armor.keys.slice(sub.first, sub.first + sub.n).map((k) => {
					const t = armor.transforms[k.key];
					return [round(k.pos), ...t.rot.map((x) => round(x, 5)), ...t.pos.map((x) => round(x))];
				});
				return { node, keys };
			})
			.filter(Boolean);
		moves[move] = { duration: round(armor.sequences[seq].duration), tracks };
	}
	const stride = footSpeed(armor, vertices, moves.run.duration);
	console.log(`${name}: ${vertices.length / 10} vertices, feet pass at ${stride} m/s`);
	return {
		name,
		nodes,
		vertices,
		moves,
		stride,
		...(fire && { fire: fireFrom(armor, fire) }),
		...(jet && {
			jet: { node: armor.nodes.findIndex((n) => armor.names[n.name] === jet.node), at: jet.at }
		})
	};
}

/**
 * An armor in a held pose, in a given skin and holding `weapon` if given, as a rigid shape with
 * its origin at its feet.
 */
function exportRider(name, poseName, skinFile, weapon) {
	const rider = readDts(`${EXTRACT}/${name}.DTS`);
	// A held pose: its keys don't change, which trackMap leaves out, so take every node's keys.
	const seq = rider.sequences.findIndex((q) => rider.names[q.name] === poseName);
	const held = new Map();
	rider.nodes.forEach((n, i) => {
		const sub = [...Array(n.nSub)]
			.map((_, k) => rider.subs[n.firstSub + k])
			.find((u) => u.seq === seq);
		if (sub && i > 0)
			held.set(
				i,
				rider.keys
					.slice(sub.first, sub.first + sub.n)
					.map((q) => ({ t: q.pos, ...rider.transforms[q.key] }))
			);
	});
	const pose = worlds(rider, [[held, 1]]);
	const skin = addLayer(`skin:${skinFile}`, () => bitmap(skinFile));
	const shot = { solid: [], glow: [] };
	for (const o of shownObjects(rider)) {
		const m = rider.meshes[o.mesh];
		const w = pose[o.node];
		const at = (v) =>
			qrot(
				w.rot,
				v.map((x, c) => x + o.offset[c])
			).map((x, c) => x + w.pos[c]);
		for (const face of m.faces) {
			const P = [0, 2, 4].map((k) => at(m.verts[face.v[k]]));
			const uvs = [0, 2, 4].map((k) => m.tex[face.v[k + 1]] ?? [0, 0]);
			const material = rider.materials[face.mat];
			const layer = /^base\./i.test(material.file) ? skin : materialLayer(material);
			push(shot.solid, P, uvs, layer, 0);
		}
	}
	if (weapon) {
		// The highest detail's gun hand: its node names end in the detail size.
		const hands = rider.nodes
			.map((n, i) => [rider.names[n.name], i])
			.filter(([n]) => /^dummy hand\d+$/.test(n))
			.sort((a, b) => +b[0].slice(10) - +a[0].slice(10));
		const hand = pose[hands[0][1]];
		const gun = readDts(`${EXTRACT}/${weapon}.DTS`);
		const parts = worlds(gun, []);
		for (const o of shownObjects(gun)) {
			const m = gun.meshes[o.mesh];
			const w = parts[o.node];
			const at = (v) => {
				const p = qrot(
					w.rot,
					v.map((x, c) => x + o.offset[c])
				).map((x, c) => x + w.pos[c]);
				return qrot(hand.rot, p).map((x, c) => x + hand.pos[c]);
			};
			for (const face of m.faces) {
				const P = [0, 2, 4].map((k) => at(m.verts[face.v[k]]));
				const uvs = [0, 2, 4].map((k) => m.tex[face.v[k + 1]] ?? [0, 0]);
				push(shot.solid, P, uvs, materialLayer(gun.materials[face.mat], gun.materials), 0);
			}
		}
	}
	return shot;
}

/** A vehicle's seat nodes: rotation (row-major 3×3) and position in the vehicle's space. */
function seatsOf(shape, names) {
	const d = readDts(`${EXTRACT}/${shape}.DTS`);
	const pose = worlds(d, []);
	return names.map((name) => {
		const w = pose[d.nodes.findIndex((n) => d.names[n.name] === name)];
		const axis = (v) => qrot(w.rot, v);
		const [x, y, z] = [axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1])];
		return {
			rot: [0, 1, 2].flatMap((r) => [x[r], y[r], z[r]]).map((v) => round(v, 5)),
			pos: w.pos.map((v) => round(v))
		};
	});
}

/**
 * A vehicle with riders baked in, each an armor in the Orb skin in a held pose, its feet on one of
 * the vehicle's seat nodes and raised by `lift` metres.
 */
function exportVehicle(shape, riders) {
	const vehicle = exportShot(shape);
	for (const { armor, seat, pose, lift = 0 } of riders) {
		const [{ rot, pos }] = seatsOf(shape, [seat]);
		const rider = exportRider(armor, pose, `${skinDir}/orb.${armor}.bmp`);
		for (let v = 0; v < rider.solid.length; v += 10) {
			const p = rider.solid.slice(v, v + 3);
			const n = rider.solid.slice(v + 6, v + 9);
			const turn = (q) =>
				[0, 1, 2].map((r) => rot[r * 3] * q[0] + rot[r * 3 + 1] * q[1] + rot[r * 3 + 2] * q[2]);
			const at = turn(p).map((x, c) => x + pos[c] + (c === 2 ? lift : 0));
			vehicle.solid.push(
				...at.map((x) => round(x)),
				...rider.solid.slice(v + 3, v + 6),
				...turn(n).map((x) => round(x, 3)),
				0
			);
		}
	}
	return vehicle;
}

const armors = ARMORS.map(exportArmor);
const trail = TRAIL.map((file) => materialLayer({ file: `${file}.bmp` }));
/** The laser rifle's beam (`sniperLaser`). */
const laser = materialLayer({ file: 'laserpulse.bmp' });
/** The mortar round (`MortarShell`), its smoke's (`mortartrail`) and explosion's frames (`mortarExp`) and the shield's hit effect. */
const mortar = exportShot('mortar');
const blast = [...Array(15)].map((_, k) =>
	materialLayer({ file: `em${String(k).padStart(2, '0')}.bmp` })
);
const smoke = [...Array(7)].map((_, k) => materialLayer({ file: `mtrl0${k}.bmp` }));
/** A chaingun bullet's ricochet (`bulletExp0`). */
const ricochet = [...Array(11)].map((_, k) =>
	materialLayer({ file: `chn${String(k).padStart(2, '0')}.bmp` })
);
const shieldShape = exportShot('shield');
const shield = {
	solid: [],
	glow: [...shieldShape.solid, ...shieldShape.glow],
	frames: [...Array(12)].map((_, k) =>
		materialLayer({ file: `shield${String(k).padStart(2, '0')}.bmp` })
	)
};
/** The disc launcher's round (`DiscShell`), the rocket and the light armor's jet flame. */
const disc = exportShot('discb');
const rocket = exportShot('rocket');
const flame = exportShot('lflame');
/** The scout with a light armor riding it, and the heavy transport with a light pilot and two heavies. */
// The scout pilot lies forward along the flyer; raised so its back shows above the hull.
const scout = exportVehicle('flyer', [
	{ armor: 'larmor', seat: 'dummy pilot128', pose: 'flyer root', lift: 0.35 }
]);
const transport = exportVehicle('hover_apc', [
	{ armor: 'larmor', seat: 'dummy pilot128', pose: 'apc pilot' }
]);
/** The transport's passenger seats, and armed medium and heavy armors in Blood Eagle and Diamond Sword skins to fill them. */
const seats = seatsOf(
	'hover_apc',
	[1, 2, 3, 4].map((k) => `dummy passenger${k}`)
);
const passengers = [
	['marmor', ['chaingun', 'plasma', 'disc']],
	['harmor', ['mortargun', 'grenadel', 'chaingun']]
].flatMap(([armor, weapons]) =>
	['beagle', 'dsword'].flatMap((team) =>
		weapons.map((weapon) =>
			exportRider(armor, 'apc root', `${EXTRACT}/${team}.${armor}.bmp`, weapon)
		)
	)
);

// Layers go left to right in rows of `COLUMNS`, keeping the image inside browsers' size limits.
const COLUMNS = 8;
const rows = Math.ceil(layers.length / COLUMNS);
const sheet = Buffer.alloc(COLUMNS * LAYER * rows * LAYER * 4);
layers.forEach((layer, i) => {
	const [x, y] = [(i % COLUMNS) * LAYER, Math.floor(i / COLUMNS) * LAYER];
	for (let row = 0; row < LAYER; row++)
		layer.copy(
			sheet,
			((y + row) * COLUMNS * LAYER + x) * 4,
			row * LAYER * 4,
			(row + 1) * LAYER * 4
		);
});
writeFileSync(skinOut, png(COLUMNS * LAYER, rows * LAYER, sheet));
writeFileSync(
	modelOut,
	JSON.stringify({
		layers: layers.length,
		cycles: [...cycles.values()],
		trail,
		laser,
		mortar,
		blast,
		smoke,
		ricochet,
		shield,
		disc,
		rocket,
		flame,
		scout,
		transport,
		seats,
		passengers,
		armors
	}) + '\n'
);
console.log(`${layers.length} texture layers`);
