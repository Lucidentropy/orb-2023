// Prints the maps.ts values that come from a mission file: the CD track, the team bases and a
// camera for each observer drop point, named after the nearest base.
//
//   node scripts/tribes/mission.mjs T:/trorbs/base/missions/Broadside.MIS
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TEAMS = ['Blood Eagle', 'Diamond Sword'];

/** The mission's object tree: { kind, name, fields, children }. */
export function readMission(file) {
	const text = readFileSync(file, 'latin1');
	const root = { kind: 'root', name: '', fields: {}, children: [] };
	const stack = [root];
	for (const line of text.split(/\r?\n/)) {
		const open = /^\s*instant\s+(\w+)(?:\s+"([^"]*)")?\s*\{/.exec(line);
		const field = /^\s*([\w[\]]+)\s*=\s*"([^"]*)";/.exec(line);
		if (open) {
			const node = { kind: open[1], name: open[2] ?? '', fields: {}, children: [] };
			stack.at(-1).children.push(node);
			stack.push(node);
		} else if (field && stack.length > 1) stack.at(-1).fields[field[1]] = field[2];
		else if (/^\s*\};/.test(line) && stack.length > 1) stack.pop();
	}
	const globals = Object.fromEntries(
		[...text.matchAll(/^\$([\w:]+)\s*=\s*"?([^";]*)"?;/gm)].map((m) => [m[1], m[2]])
	);
	return { root, globals };
}

const numbers = (text) => text.trim().split(/\s+/).map(Number);
const round = (x, places = 3) => +x.toFixed(places);

/** Every node under node, depth first. */
function* walk(node) {
	for (const child of node.children) {
		yield child;
		yield* walk(child);
	}
}

/** The values maps.ts needs, from a .MIS file. */
export function missionValues(file) {
	const { root, globals } = readMission(file);
	const groups = [...walk(root)];
	// A team's base is its largest interior, the one with the most lighting states, or else the middle of its spawn points.
	const bases = groups
		.filter((g) => g.kind === 'TeamGroup')
		.map((team) => {
			const interiors = [...walk(team)].filter((n) => n.kind === 'InteriorShape');
			const base = interiors.sort(
				(a, b) => numbers(b.fields.lightParams ?? '0')[0] - numbers(a.fields.lightParams ?? '0')[0]
			)[0];
			if (base) {
				const [x, y, z] = numbers(base.fields.position);
				return [round(x), round(y), round(z), round(numbers(base.fields.rotation)[2], 5)];
			}
			// Capture and Hold teams may own no interior, only spawn points: use their middle.
			const spots = [...walk(team)]
				.filter((n) => n.kind === 'Marker')
				.map((n) => numbers(n.fields.position));
			const mid = [0, 1, 2].map((k) => spots.reduce((sum, p) => sum + p[k], 0) / spots.length);
			return [round(mid[0]), round(mid[1]), round(mid[2]), 0];
		});
	const drops = groups.find((g) => /^ObserverDropPoints$/i.test(g.name))?.children ?? [];
	const count = {};
	const observers = drops.map((marker) => {
		const [x, y, z] = numbers(marker.fields.position);
		const [tilt, , heading] = numbers(marker.fields.rotation);
		const near = bases
			.map(([bx, by], team) => [Math.hypot(x - bx, y - by), team])
			.sort((a, b) => a[0] - b[0])[0];
		const team = near && near[0] < 120 ? TEAMS[near[1]] : 'Midfield';
		count[team] = (count[team] ?? 0) + 1;
		return [`${team} Camera ${count[team]}`, round(x), round(y), round(z), tilt, heading];
	});
	// Each team's drop points, inside and outside its base; the scene picks the outdoor ones for bots.
	const spawns = groups
		.filter((g) => g.kind === 'TeamGroup')
		.map((team) =>
			[...walk(team)]
				.filter((n) => n.kind === 'DropPointGroup')
				.flatMap((g) => [...walk(g)].filter((n) => n.kind === 'Marker'))
				.map((n) => numbers(n.fields.position).map((v) => round(v)))
		);
	const field = (kind, key) => groups.find((g) => g.kind === kind)?.fields[key];
	const sky = groups.find((g) => g.kind === 'Sky');
	const weather = groups.find(
		({ kind, fields }) => kind === 'Snowfall' && !/^true$/i.test(fields.suspendRendering)
	)?.fields;
	const rain = weather && /^true$/i.test(weather.rain) ? weather : undefined;
	const snow = weather && !rain ? weather : undefined;
	return {
		origin: numbers(field('SimTerrain', 'position') ?? '-3072')[0],
		haze: [+field('SimTerrain', 'hazeDistance'), +field('SimTerrain', 'visibleDistance')],
		skySize: [+sky?.fields.size, Number(sky?.fields.distance ?? 800)],
		skyColor: sky && !sky.fields.dmlName ? numbers(sky.fields.skyColor) : undefined,
		skyShift: +(sky?.fields['textures[0]'] ?? 0),
		sun: [+field('Planet', 'azimuth'), +field('Planet', 'incidence')],
		rain: rain && { intensity: +rain.intensity, wind: numbers(rain.wind) },
		snow: snow && { intensity: +snow.intensity, wind: numbers(snow.wind) },
		cdTrack: globals.cdTrack === undefined ? undefined : +globals.cdTrack,
		missionType: globals['Game::missionType'],
		bases,
		observers,
		spawns
	};
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const v = missionValues(process.argv[2]);
	console.log(`origin: ${v.origin},
haze: ${JSON.stringify(v.haze)},
cdTrack: ${v.cdTrack},
skyHeight: Math.atan(${v.skySize[0]} / ${v.skySize[1]}),${v.skyShift ? `\nskyShift: ${v.skyShift},` : ''}${v.skyColor ? `\nskyColor: ${JSON.stringify(v.skyColor)},` : ''}
sun: { azimuth: (${v.sun[0]} * Math.PI) / 180, incidence: (${v.sun[1]} * Math.PI) / 180 },
${v.rain ? `rain: ${JSON.stringify(v.rain)},\n` : ''}${v.snow ? `snow: ${JSON.stringify(v.snow)},\n` : ''}bases: ${JSON.stringify(v.bases)},
observers: [`);
	for (const camera of v.observers) console.log(`\t${JSON.stringify(camera)},`);
	console.log(']');
	console.log(`spawns: [\n${v.spawns.map((team) => `\t${JSON.stringify(team)}`).join(',\n')}\n]`);
	console.log(`// Mission type ${v.missionType ?? 'not set'}`);
}
