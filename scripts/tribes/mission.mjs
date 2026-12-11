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
		const open = /^\s*instant\s+(\w+)\s+"([^"]*)"\s*\{/.exec(line);
		const field = /^\s*(\w+)\s*=\s*"([^"]*)";/.exec(line);
		if (open) {
			const node = { kind: open[1], name: open[2], fields: {}, children: [] };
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
	// A team's base is its largest interior, the one with the most lighting states.
	const bases = groups
		.filter((g) => g.kind === 'TeamGroup')
		.map((team) => {
			const interiors = [...walk(team)].filter((n) => n.kind === 'InteriorShape');
			const base = interiors.sort(
				(a, b) => numbers(b.fields.lightParams ?? '0')[0] - numbers(a.fields.lightParams ?? '0')[0]
			)[0];
			const [x, y, z] = numbers(base.fields.position);
			return [round(x), round(y), round(z), round(numbers(base.fields.rotation)[2], 5)];
		});
	const drops = groups.find((g) => g.name === 'ObserverDropPoints')?.children ?? [];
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
	return {
		cdTrack: globals.cdTrack === undefined ? undefined : +globals.cdTrack,
		missionType: globals['Game::missionType'],
		bases,
		observers
	};
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const values = missionValues(process.argv[2]);
	console.log(`cdTrack: ${values.cdTrack},  // mission type ${values.missionType}`);
	console.log(`bases: ${JSON.stringify(values.bases)},`);
	console.log('observers: [');
	for (const camera of values.observers) console.log(`\t${JSON.stringify(camera)},`);
	console.log(']');
}
