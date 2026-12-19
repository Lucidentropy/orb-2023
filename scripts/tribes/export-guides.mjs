// Writes each map's guide: one Markdown document with what another tool or AI needs to rebuild the
// map. The site serves them at /tribes?map=<id>&ai (src/lib/server/tribesMapGuide.ts).
//
//   node --experimental-strip-types scripts/tribes/export-guides.mjs [map id ...]
//
// Reads maps.ts, the served map files in static/, the sources in data/tribes and the missions in
// TRIBES_MISSIONS (default T:/trorbs/base/missions). Re-run it after adding or re-exporting a map.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { ARMORS } from '../../src/lib/data/tribes/base/armors.ts';
import { tribesMaps } from '../../src/lib/data/tribes/maps.ts';
import { example, formats, OBJECT_NOTES } from './guide-text.mjs';
import { readDig } from './interiors/dig.mjs';
import { ALL_SHAPES, buildShapes, SHAPES } from './interiors/shapes.mjs';
import { readMission } from './mission.mjs';
import { lzhuf } from './terrain/lzhuf.mjs';

const MISSIONS = process.env.TRIBES_MISSIONS ?? 'T:/trorbs/base/missions';
const SOURCES = 'data/tribes';
const OUT = 'src/lib/data/tribes/guides';
const SITE = 'https://clanorb.com';
const SQUARE = 8;
/** The longest side, in squares, printed at full detail. */
const MAX_DETAIL = 128;
const TEAMS = ['Blood Eagle', 'Diamond Sword', 'Children of the Phoenix', 'Starwolf'];
const TILE_CELL = 64;
const MODEL_CELL = 256;

const round = (x, places = 2) => +x.toFixed(places) + 0;
const numbers = (text) => text.trim().split(/\s+/).map(Number);
const list = (values, places = 2) => values.map((x) => round(x, places)).join(', ');
const xyz = (text, places) => list(numbers(text), places);
const degrees = (angle) => round((angle * 180) / Math.PI, 1);
const wrap = (x, size) => ((x % size) + size) % size;
const hex = (rgb) => '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
const table = (head, rows) =>
	[head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');

function findFile(dir, name) {
	const file = readdirSync(dir).find((f) => f.toLowerCase() === name.toLowerCase());
	if (!file) throw new Error(`Missing ${name} in ${dir}`);
	return `${dir}/${file}`;
}

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG. */
function readPng(file) {
	const b = readFileSync(file);
	const [w, h, depth, type] = [b.readUInt32BE(16), b.readUInt32BE(20), b[24], b[25]];
	const channels = { 2: 3, 6: 4 }[type];
	if (depth !== 8 || !channels || b[28]) throw new Error(`Unsupported PNG ${file}`);
	const parts = [];
	for (let p = 8; p < b.length; p += 12 + b.readUInt32BE(p))
		if (b.toString('latin1', p + 4, p + 8) === 'IDAT')
			parts.push(b.subarray(p + 8, p + 8 + b.readUInt32BE(p)));
	const raw = inflateSync(Buffer.concat(parts));
	const stride = w * channels;
	const px = Buffer.alloc(stride * h);
	for (let y = 0; y < h; y++) {
		const filter = raw[y * (stride + 1)];
		for (let x = 0; x < stride; x++) {
			const left = x >= channels ? px[y * stride + x - channels] : 0;
			const up = y ? px[(y - 1) * stride + x] : 0;
			const corner = y && x >= channels ? px[(y - 1) * stride + x - channels] : 0;
			const p = left + up - corner;
			const [a, c, d] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
			const paeth = a <= c && a <= d ? left : c <= d ? up : corner;
			px[y * stride + x] =
				raw[y * (stride + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter];
		}
	}
	return { w, h, channels, px };
}

/** The mean colour of a rectangle of an image. */
function average({ w, channels, px }, x0, y0, width, height) {
	const sum = [0, 0, 0];
	for (let y = y0; y < y0 + height; y++)
		for (let x = x0; x < x0 + width; x++)
			for (let c = 0; c < 3; c++) sum[c] += px[(y * w + x) * channels + c];
	return hex(sum.map((s) => s / (width * height)));
}

/** The mean colour of a sheet's numbered cell. */
function cellColor(img, cell, k) {
	const cols = img.w / cell;
	return average(img, (k % cols) * cell, Math.floor(k / cols) * cell, cell, cell);
}

/** The filenames of a serialized TS::MaterialList's first detail level (see export-terrain.mjs). */
function materialNames(data) {
	const classLength = data.readUInt16LE(8);
	const header = 10 + classLength + (classLength & 1);
	const stride = { 2: 48, 3: 60, 4: 64 }[data.readUInt32LE(header)];
	if (!stride) throw new Error('Unsupported material list');
	return Array.from({ length: data.readUInt32LE(header + 8) }, (_, i) => {
		const at = header + 12 + stride * i + 16;
		return data
			.toString('latin1', at, at + 32)
			.split('\0', 1)[0]
			.toLowerCase();
	});
}

/** Reads a models file written by writeModels in interiors/sheet.mjs. */
function readModels(file) {
	const b = readFileSync(file);
	const length = b.readUInt32LE(0);
	const meta = JSON.parse(b.toString('utf8', 4, 4 + length));
	const start = Math.ceil((4 + length) / 4) * 4;
	const count = Object.values(meta.models).reduce((n, m) => n + m.vertices, 0);
	const body = b.buffer.slice(b.byteOffset + start, b.byteOffset + b.length);
	return {
		...meta,
		vertices: new Float32Array(body, 0, count * 12),
		indices: new Uint32Array(body, count * 48)
	};
}

/** Turns a vector by a quaternion (x, y, z, w). */
function turn([x, y, z, w], v) {
	const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
	return [
		v[0] + w * t[0] + y * t[2] - z * t[1],
		v[1] + w * t[1] + z * t[0] - x * t[2],
		v[2] + w * t[2] + x * t[1] - y * t[0]
	];
}

/** Returns a reader for a model's vertices in game axes, with a shape's parts at rest. */
function vertexReader(file, name) {
	const { vertex } = file.models[name];
	const nodes = file.shapes?.[name]?.nodes;
	return (i) => {
		const at = (vertex + i) * 12;
		let v = [...file.vertices.subarray(at, at + 3)];
		if (!nodes) return [v[0], -v[2], v[1]];
		for (let n = file.vertices[at + 9]; n >= 0; n = nodes[n].parent)
			v = turn(nodes[n].rot, v).map((c, k) => c + nodes[n].pos[k]);
		return v;
	};
}

/** A model's bounds in game axes, and the area each texture layer covers, largest first. */
function measure(file, name) {
	const { vertex, vertices, index, indices } = file.models[name];
	const at = vertexReader(file, name);
	const low = [Infinity, Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	for (let i = 0; i < vertices; i++)
		at(i).forEach((v, k) => {
			low[k] = Math.min(low[k], v);
			high[k] = Math.max(high[k], v);
		});
	const areas = new Map();
	for (let i = index; i < index + indices; i += 3) {
		const [a, b, c] = [0, 1, 2].map((k) => at(file.indices[i + k]));
		const [e, f] = [b, c].map((p) => p.map((v, k) => v - a[k]));
		const cross = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
		const layer = file.vertices[(vertex + file.indices[i]) * 12 + 5];
		areas.set(layer, (areas.get(layer) ?? 0) + Math.hypot(...cross) / 2);
	}
	return {
		low,
		high,
		size: high.map((v, k) => round(v - low[k], 1)).join(' × '),
		areas: [...areas].sort((a, b) => b[1] - a[1]),
		triangles: indices / 3
	};
}

/** The bitmap behind each tile slot, in the order export-terrain.mjs numbers them. */
function tileNames(terrain, world) {
	const dir = `${SOURCES}/terrain-source${terrain === 'broadside' ? '' : `/${terrain}`}`;
	const files = readdirSync(dir);
	const index = files.find((f) => /\.dtf$/i.test(f));
	let materials = 'lush.dml';
	if (index) {
		const dtf = readFileSync(`${dir}/${index}`);
		materials = dtf.toString('latin1', 16, 16 + dtf.readUInt32LE(12)).split('\0', 1)[0];
	}
	const names = materialNames(
		readFileSync(findFile(`${SOURCES}/world-source/${world}`, materials))
	);
	// The .dtb layout is described in readDtb in export-terrain.mjs.
	const b = readFileSync(`${dir}/${files.find((f) => /\.dtb$/i.test(f))}`);
	const bytes = b.readInt32LE(44) * b.readInt32LE(48) * 2;
	let at = lzhuf(b, 56, b.readUInt32LE(52)).end - 4;
	while (b.readUInt32LE(at) !== bytes) at++;
	const { out } = lzhuf(b, at + 4, bytes);
	const used = new Set();
	for (let i = 1; i < bytes; i += 2) used.add(out[i]);
	return [...used].sort((a, b) => a - b).map((m) => names[m]);
}

/** The bitmap behind each texture layer, in the order export-interiors.mjs numbers them. */
function interiorTextures(id, models) {
	const dir = `${SOURCES}/interiors-source${id === 'broadside' ? '' : `/${id}`}/ints`;
	const names = new Set();
	for (const model of Object.keys(models)) {
		const materials = materialNames(readFileSync(findFile(dir, `${model}.dml`)));
		for (const { material } of readDig(findFile(dir, `${model}-00.dig`)).surfaces)
			if (material !== 255 && materials[material]) names.add(materials[material]);
	}
	return [...names];
}

/** The bitmap behind each texture layer of the shared shapes file. */
function shapeTextures() {
	const log = console.log;
	console.log = () => {};
	try {
		// Bitmaps are only read here to check that force fields are additive (0x10).
		return buildShapes(ALL_SHAPES, () => ({ flags: 0x10 })).texList;
	} finally {
		console.log = log;
	}
}

const withTeams = (text) => text.replace(/<vServer::teamName(\d)>/gi, (_, n) => TEAMS[n]);

/** The mission type and briefing the game shows, from the mission's .dsc. */
function readBriefing(file) {
	if (!existsSync(file)) return { type: undefined, lines: [] };
	const text = readFileSync(file, 'latin1');
	const body = text.slice(text.indexOf('$MDESC::Text'));
	const briefing = [...body.matchAll(/"([^"]*)"/g)].map((m) => m[1]).join('');
	return {
		type: /\$MDESC::Type\s*=\s*"([^"]*)"/.exec(text)?.[1],
		lines: withTeams(briefing)
			.replace(/<[^<>]*>/g, '')
			.replace(/# of/g, 'Number of')
			.split('\\n')
			.map((line) => line.replace(/\s+/g, ' ').trim())
			.filter(Boolean)
	};
}

/** Every object in the mission with its parent, its team and the named group it sits under. */
function* missionObjects(node, team = null, group = '') {
	// The game numbers teams by their order; a group's name can be wrong.
	const teams = node.children.filter(({ kind }) => kind === 'TeamGroup');
	for (const child of node.children) {
		const isTeam = child.kind === 'TeamGroup';
		if (!isTeam && !/^(Sim|DropPoint)Group$/i.test(child.kind)) {
			yield { ...child, team, group, parent: node };
			continue;
		}
		const unnamed = isTeam || /^(MissionGroup|Teams)$/i.test(child.name);
		yield* missionObjects(
			child,
			isTeam ? teams.indexOf(child) : team,
			unnamed ? group : [group, child.name].filter(Boolean).join(' / ')
		);
	}
}

const teamName = (team) => (team === null ? 'none' : (TEAMS[team] ?? `Team ${team}`));
const objectName = ({ fields, name }) =>
	withTeams(fields.objectiveName || fields.name || name || '-')
		.replace(/\|/g, '/')
		.trim();

const shapes = readModels('static/data/tribes/base/shapes.bin');
const shapeLayers = shapeTextures();
const shapeOf = new Map(Object.entries(SHAPES).map(([k, v]) => [k.toLowerCase(), v]));
const missionFiles = new Map(
	readdirSync(MISSIONS).map((f) => [f.toLowerCase().replace(/_/g, ''), f])
);
const { forward, maxJetForward } = ARMORS.light;
const playerHeight = measure(shapes, 'larmor-beagle').size.split(' × ')[2];

function overview(map, { globals, briefing, palette, bounds, objects }) {
	const setting = (name) =>
		Object.entries(globals).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
	const type = [briefing.type, setting('Game::missionType')].filter(Boolean).join(', ');
	const limit = setting('teamScoreLimit');
	const facts = [
		`- Map id: \`${map.id}\``,
		type && `- Mission type: ${type}`,
		limit && `- Score limit: ${limit}`,
		`- World: ${palette.split('.')[0]} (palette \`${palette}\`)`,
		bounds && `- Play area: x ${bounds[0]} to ${bounds[2]}, y ${bounds[1]} to ${bounds[3]}`,
		`- Preview: ${SITE}/tribes?map=${map.id}`
	];
	const places = objects.filter(
		({ kind, fields }) => kind === 'Marker' && /^MapMarker$/i.test(fields.dataBlock)
	);
	return [
		'## 1. Overview',
		facts.filter(Boolean).join('\n'),
		briefing.lines.length &&
			`Briefing from the game:\n\n${briefing.lines.map((line) => `> ${line}`).join('\n>\n')}`,
		places.length &&
			`Named places:\n\n${table(
				['Place', 'Team', 'Position x, y, z'],
				places.map((p) => [objectName(p), teamName(p.team), xyz(p.fields.position)])
			)}`
	];
}

const coordinates = () => [
	'## 2. Coordinates',
	`- Right-handed, z up: x is east, y is north, z is height. 1 unit is 1 m.
- Rotations are \`rx, ry, rz\`. A point \`v\` of a model lands at \`position + Rz(rz) · Rx(rx) · Ry(ry) · v\`, each a standard right-handed rotation matrix.
- For a y-up engine, use \`(x, z, -y)\`. The building vertices in \`interiors.bin\` are already stored that way.
- Scale reference: a player in light armor is ${playerHeight} m tall, runs at ${forward} m/s and jets forward at up to ${maxJetForward} m/s.`
];

function environment(map, { objects }) {
	const fieldsOf = (kind) => objects.find((o) => o.kind === kind)?.fields;
	const light = fieldsOf('Planet') ?? fieldsOf('SimLight') ?? {};
	const sunlight = light.intensity ?? light.color;
	// Some missions light the map with a SimLight, which has a direction instead of a Planet's angles.
	const [x, y, z] = light.aim ? numbers(light.aim).map((v) => -v) : [];
	const azimuth = light.aim ? Math.atan2(x, y) : map.sun.azimuth;
	const incidence = light.aim ? Math.atan2(z, Math.hypot(x, y)) : map.sun.incidence;
	const toSun = [
		Math.sin(azimuth) * Math.cos(incidence),
		Math.cos(azimuth) * Math.cos(incidence),
		Math.sin(incidence)
	];
	const sky = map.world.sky && readPng(`static${map.world.sky}`);
	const panels = sky && sky.w / sky.h;
	const haze = sky ? average(sky, 0, sky.h - 1, sky.w, 1) : hex(map.skyColor.map((c) => c * 255));
	const weather = map.rain ?? map.snow;
	const facts = [
		`- Direction to the sun: (${list(toSun, 3)}), azimuth ${degrees(azimuth)}° clockwise from north, ${degrees(incidence)}° above the horizon.`,
		sunlight && `- Sunlight RGB (0 to 1): ${xyz(sunlight)}`,
		light.ambient && `- Ambient light RGB (0 to 1): ${xyz(light.ambient)}`,
		`- Haze: starts at ${map.haze[0]} m and is solid at ${map.haze[1]} m, the view distance. Colour ${haze}.`,
		sky
			? `- Sky: ${SITE}${map.world.sky}, a band of ${panels} panels around the viewer. The bottom row (${haze}) sits on the horizon and the top row (${average(sky, 0, 0, sky.w, 1)}) at ${degrees(map.skyHeight)}° up, filling the sky above it. Each panel covers 22.5°, so the band goes around ${16 / panels === 1 ? 'once' : 'twice'}. Panel ${map.skyShift ?? 0} (from 0) starts at north and they run clockwise.`
			: `- Sky: no texture, a solid ${haze}.`,
		fieldsOf('StarField') && '- Stars are drawn in the sky.',
		weather
			? `- Weather: ${map.rain ? 'rain' : 'snow'}, intensity ${weather.intensity} (0 to 1), wind (${list(weather.wind)}) in x, y, z.`
			: '- Weather: none.',
		`- Gravity: (${xyz(fieldsOf('SimTerrain').contGravity ?? '0 0 -20')}) m/s².`
	];
	return ['## 3. Environment', facts.filter(Boolean).join('\n')];
}

const PLACE = ['Name', 'Team', 'Group', 'Position x, y, z', 'Rotation rx, ry, rz'];
const placeRow = (object) => [
	object.fields.fileName?.replace(/(?:\.\d+)?\.dis$/i, '') ?? object.fields.dataBlock,
	objectName(object),
	teamName(object.team),
	object.group || '-',
	xyz(object.fields.position),
	xyz(object.fields.rotation, 4)
];

function objectTables(map, { objects }) {
	const ofKind = (...kinds) => objects.filter(({ kind }) => kinds.includes(kind));
	const section = (title, items, note, head, row) =>
		items.length ? [`### ${title} (${items.length})`, note, table(head, items.map(row))] : [];
	const path = (object) => {
		const points = object.parent.children
			.find(({ kind }) => kind === 'SimPath')
			?.children.filter(({ fields }) => /^PathMarker$/i.test(fields.dataBlock));
		return (points?.length ? points : [object])
			.map(({ fields }) => `(${xyz(fields.position)}) / (${xyz(fields.rotation, 4)})`)
			.join(' → ');
	};
	const spawns = ofKind('Marker').filter(
		({ fields, group }) =>
			/^DropPointMarker$/i.test(fields.dataBlock) && !/ObserverDropPoints/i.test(group)
	);
	const spawnGroups = Map.groupBy(
		spawns,
		({ team, group }) => `${teamName(team)}, ${group || 'no group'}`
	);
	const heading = ({ fields }) => round(numbers(fields.rotation)[2]);
	return [
		'## 4. Objects',
		'Everything the mission places. "Team" is the side that owns it at the start; "none" is neutral or capturable. "Group" is the mission folder it sits in: objects that share one, such as a tower, its switch and its turrets, belong together.',
		...section(
			'Buildings and rocks',
			ofKind('InteriorShape'),
			'"Model" is listed in section 5.',
			['Model', ...PLACE],
			placeRow
		),
		...section(
			'Equipment, turrets and items',
			ofKind('StaticShape', 'Turret', 'Sensor', 'Item'),
			'"Type" is described in section 6.',
			['Type', ...PLACE],
			placeRow
		),
		...section(
			'Elevators and doors',
			ofKind('Moveable'),
			'Each moves between its path points. Elevators start at the first point. Doors are open at the first point and closed at the last.',
			['Type', 'Name', 'Team', 'Group', 'Path: (position) / (rotation) of each point'],
			(object) => [...placeRow(object).slice(0, 4), path(object)]
		),
		...section(
			'Triggers',
			ofKind('Trigger'),
			'Volumes that work the elevator or door in the same group while a player is inside.',
			['Type', ...PLACE, 'Box min x, y, z, max x, y, z'],
			(object) => [...placeRow(object), xyz(object.fields.boundingBox)]
		),
		...section(
			'Point lights',
			ofKind('SimLight').filter(({ fields }) => fields.type === '2'),
			'Their light on buildings is already baked into the lightmaps.',
			['Position x, y, z', 'Range', 'RGB'],
			({ fields }) => [xyz(fields.position), fields.range, xyz(fields.color)]
		),
		...(spawns.length
			? [
					`### Spawn points (${spawns.length})`,
					'By team and group. Each is (x, y, z, heading rz).',
					[...spawnGroups]
						.map(
							([name, points]) =>
								`- ${name}: ${points.map((p) => `(${xyz(p.fields.position, 1)}, ${heading(p)})`).join(' ')}`
						)
						.join('\n')
				]
			: []),
		...section(
			'Viewpoints',
			map.observers,
			"The mission's observer cameras, for comparing a rebuild with the original.",
			['Camera', 'Position x, y, z', 'Pitch (negative looks down)', 'Heading rz'],
			([name, x, y, z, pitch, rz]) => [name, list([x, y, z]), round(pitch, 3), round(rz, 3)]
		)
	];
}

const buildingTable = ({ interiors, layers }) => [
	'## 5. Buildings',
	"Sizes are in the model's own axes before its rotation. Textures are listed with their layer in `interiors.png` and the area they cover, largest first. The full geometry, inside and out, is in `interiors.bin` (section 8).",
	table(
		[
			'Model',
			'Placed',
			'Size x × y × z',
			'Min corner',
			'Max corner',
			'Triangles',
			'Textures (layer, m²)'
		],
		Object.keys(interiors.models).map((name) => {
			const { size, low, high, triangles, areas } = measure(interiors, name);
			return [
				name,
				interiors.placements.filter((p) => p.model === name).length,
				size,
				list(low, 1),
				list(high, 1),
				triangles,
				areas.map(([k, area]) => `${layers[k]} (${k}, ${Math.round(area)})`).join(', ')
			];
		})
	)
];

function shapeTable({ objects }) {
	const types = new Map(
		objects
			.filter(({ kind }) => /^(StaticShape|Turret|Sensor|Item|Moveable)$/.test(kind))
			.map(({ fields }) => [fields.dataBlock.toLowerCase(), fields.dataBlock])
	);
	if (!types.size) return [];
	return [
		'## 6. Shapes',
		'What each object type in section 4 is. Sizes are at rest, before rotation. The geometry is in `shapes.bin` (section 8) under the shape name; a dash means that file does not have it.',
		table(
			['Type', 'What it is', 'Shape', 'Size x × y × z', 'Textures (layer)'],
			[...types].map(([key, type]) => {
				const note = OBJECT_NOTES[key];
				if (!note) console.warn(`No description for ${type} in guide-text.mjs`);
				const shape = shapeOf.get(key);
				if (!shape) return [type, note ?? '-', '-', '-', '-'];
				const { size, areas } = measure(shapes, shape === 'flag' ? 'flag-beagle' : shape);
				return [
					type,
					note ?? '-',
					shape === 'flag' ? 'flag-beagle, flag-dsword' : shape,
					size,
					areas.map(([k]) => `${shapeLayers[k]} (${k})`).join(', ')
				];
			})
		)
	];
}

function textureTables(map, { layers, ground, names }) {
	const tiles = readPng(`static${map.world.tiles}`);
	const sheet = readPng(`static${map.interiors.textures}`);
	const { size, slot, isHole } = ground;
	const counts = names.map(() => 0);
	const share = (count) => round((count / (size * size)) * 100) || '<0.01';
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) if (!isHole(i, j)) counts[slot(i, j)]++;
	return [
		'## 7. Textures',
		'Colours are the mean of each texture, for picking or generating replacements without the images.',
		`### Ground tiles (${names.length})`,
		`Image: ${SITE}${map.world.tiles}. Cells are ${TILE_CELL} × ${TILE_CELL} px, ${tiles.w / TILE_CELL} to a row, numbered from 0 at the top left. One tile covers one ${SQUARE} × ${SQUARE} m square.`,
		table(
			['Tile', 'Bitmap', 'Colour', 'Share of the ground'],
			names.map((name, k) => [k, name, cellColor(tiles, TILE_CELL, k), `${share(counts[k])}%`])
		),
		`### Building textures (${layers.length})`,
		`Image: ${SITE}${map.interiors.textures}. Cells are ${MODEL_CELL} × ${MODEL_CELL} px, ${sheet.w / MODEL_CELL} to a row, numbered from 0 at the top left. Smaller bitmaps are stretched to fill their cell.`,
		table(
			['Layer', 'Bitmap', 'Colour'],
			layers.map((name, k) => [k, name, cellColor(sheet, MODEL_CELL, k)])
		)
	];
}

function readGround(map) {
	const b = readFileSync(`static${map.terrain}`);
	const size = Math.round(Math.sqrt(b.length / 5));
	const area = size * size;
	const [low, span] = map.heightRange;
	const cell = (i, j) => wrap(j, size) * size + wrap(i, size);
	const flags = (i, j) => b[area * 4 + cell(i, j)];
	return {
		size,
		low,
		span,
		flags,
		height: (i, j) => low + (b.readUInt16LE(cell(i, j) * 2) / 65535) * span,
		slot: (i, j) => b[area * 3 + cell(i, j)],
		isHole: (i, j) => (flags(i, j) & 0x38) !== 0
	};
}

function terrainGrids({ origin }, { ground, bounds }) {
	const { size, height, slot, flags, isHole } = ground;
	const at = (k) => origin + k * SQUARE;
	const steps = (from, to, by) =>
		Array.from({ length: Math.ceil((to - from) / by) }, (_, k) => from + k * by);
	/** Rows of a grid, each led by its y, under a row of x values. */
	const grid = ([i0, i1, j0, j1], by, value) => {
		const columns = steps(i0, i1, by);
		return [
			'```',
			`y\\x ${columns.map(at).join(' ')}`,
			...steps(j0, j1, by).map((j) => `${at(j)}: ${columns.map((i) => value(i, j)).join(' ')}`),
			'```'
		].join('\n');
	};

	const block = [0, size, 0, size];
	const heights = steps(0, size, 1).flatMap((j) => steps(0, size, 1).map((i) => height(i, j)));
	const holes = steps(0, size, 1).reduce(
		(n, j) => n + steps(0, size, 1).filter((i) => isHole(i, j)).length,
		0
	);

	// Small blocks are printed whole. Large ones get the play area, trimmed around its middle.
	let detail = block;
	let trimmed = false;
	if (size > 128 && bounds) {
		const [x0, y0, x1, y1] = bounds.map((v) => (v - origin) / SQUARE);
		const fit = (from, to) => {
			const [a, b] = [Math.floor(from), Math.ceil(to) + 1];
			if (b - a <= MAX_DETAIL) return [a, b];
			trimmed = true;
			const middle = Math.round((a + b) / 2);
			return [middle - MAX_DETAIL / 2, middle + MAX_DETAIL / 2];
		};
		detail = [...fit(x0, x1), ...fit(y0, y1)];
	}
	const covers =
		detail === block ? 'the whole block' : `the ${trimmed ? 'middle of the ' : ''}play area`;
	return [
		'## 9. Terrain',
		`- The ground is a grid of ${size} × ${size} squares of ${SQUARE} m. Corner (i, j) is at x = ${origin} + ${SQUARE}i, y = ${origin} + ${SQUARE}j.
- The block repeats every ${size * SQUARE} m in both directions without end, so wrap i and j into 0 to ${size - 1}.
- Heights run from ${round(Math.min(...heights))} to ${round(Math.max(...heights))} m and are linear between corners.
- ${holes ? `${holes} squares are holes with no ground, where a building goes below the surface.` : 'There are no holes.'}`,
		'In the grids below, each row starts with its y and columns run west to east under their x. Rows run south to north down the page.',
		...(detail === block
			? []
			: [
					`### Heights of the whole block, every ${(size / 64) * SQUARE} m`,
					'In whole meters.',
					grid(block, size / 64, (i, j) => Math.round(height(i, j)))
				]),
		`### Heights of ${covers}, every ${SQUARE} m`,
		`Full detail, in decimeters (234 is 23.4 m).${trimmed ? ' The play area is larger than this; `terrain.bin` has the rest at the same detail.' : ''}`,
		grid(detail, 1, (i, j) => Math.round(height(i, j) * 10)),
		`### Ground tiles of ${covers}`,
		'One entry per square, whose south-west corner is the given x and y: the tile number from section 7, then a letter for how the tile is turned, or `-` for a hole. With s running east and t north across the square (0 to 1), sample the tile at u, v (0 to 1, v down the image):',
		'`a` u=s, v=1-t; `b` u=1-t, v=1-s; `c` u=1-s, v=1-t; `d` u=t, v=1-s; `e` u=s, v=t; `f` u=1-t, v=s; `g` u=1-s, v=t; `h` u=t, v=s.',
		grid(detail, 1, (i, j) => (isHole(i, j) ? '-' : `${slot(i, j)}${'abcdefgh'[flags(i, j) & 7]}`))
	];
}

function buildGuide(map) {
	const misFile = missionFiles.get(`${map.id}.mis`);
	if (!misFile) throw new Error(`No mission for ${map.id}`);
	const { root, globals } = readMission(`${MISSIONS}/${misFile}`);
	const interiors = readModels(`static${map.interiors.data}`);
	const { palette } = interiors;
	const objects = [...missionObjects(root)];
	const center = objects.find(({ kind }) => kind === 'MissionCenterPos')?.fields;
	const ground = readGround(map);
	const data = {
		globals,
		objects,
		interiors,
		palette,
		ground,
		briefing: readBriefing(`${MISSIONS}/${misFile.replace(/\.mis$/i, '.dsc')}`),
		bounds: center && [+center.x, +center.y, +center.x + +center.w, +center.y + +center.h],
		layers: interiorTextures(map.id, interiors.models),
		names: tileNames(map.terrain.split('/').at(-2), palette.split('.')[0])
	};

	// The names come from the sources and the numbers from the served files, so check they agree.
	let layers = 0;
	for (let i = 5; i < interiors.vertices.length; i += 12)
		layers = Math.max(layers, interiors.vertices[i] + 1);
	let tiles = 0;
	for (let j = 0; j < ground.size; j++)
		for (let i = 0; i < ground.size; i++) tiles = Math.max(tiles, ground.slot(i, j) + 1);
	if (layers !== data.layers.length || tiles !== data.names.length)
		throw new Error(
			`${map.id}: ${data.layers.length} texture names for ${layers} layers, ${data.names.length} tile names for ${tiles} tiles`
		);

	const files = {
		id: map.id,
		origin: map.origin,
		size: ground.size,
		low: ground.low,
		span: ground.span,
		terrain: SITE + map.terrain,
		tiles: SITE + map.world.tiles,
		interiors: SITE + map.interiors.data,
		textures: SITE + map.interiors.textures,
		lightmaps: SITE + map.interiors.lightmaps,
		shapes: `${SITE}/data/tribes/base/shapes.bin`,
		shapeTextures: `${SITE}/images/tribes/base/shapes/${palette}.png`
	};
	const parts = [
		`# ${map.name} (Starsiege: Tribes map)`,
		`A description of the ${map.name} map from Starsiege: Tribes (1998), for rebuilding it in another game or engine. The values come from the game's own mission, terrain and model files. Lengths are in meters and angles in radians unless noted.`,
		'Sections: 1 Overview, 2 Coordinates, 3 Environment, 4 Objects, 5 Buildings, 6 Shapes, 7 Textures, 8 Files and formats, 9 Terrain. The last line is "End of map."; if it is missing, this copy was cut short.',
		...overview(map, data),
		...coordinates(),
		...environment(map, data),
		...objectTables(map, data),
		...buildingTable(data),
		...shapeTable(data),
		...textureTables(map, data),
		'## 8. Files and formats',
		formats(files),
		example(files),
		...terrainGrids(map, data),
		'End of map.'
	];
	return parts.filter(Boolean).join('\n\n') + '\n';
}

mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);
for (const id of wanted.length ? wanted : Object.keys(tribesMaps)) {
	if (!Object.hasOwn(tribesMaps, id)) throw new Error(`Unknown map ${id}`);
	const guide = buildGuide(tribesMaps[id]);
	writeFileSync(`${OUT}/${id}.md`, guide);
	console.log(id, `${Math.round(guide.length / 1024)} KB`);
}
