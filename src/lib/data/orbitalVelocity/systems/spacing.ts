import type {
	Planet,
	PlanetSurface,
	StationClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { isCloud, shiningRadius } from '../phenomena';
import { ownRadius, reachWithCompanion, sizeOf } from '../planets';

type Range = [number, number];

/**
 * The sizes planets are picked at, which decide what's on and around them, and the sizes that makes
 * them in the game. Anything over 700 needs maps that take four times the memory.
 */
const SIZES: Record<Exclude<PlanetSurface['type'], 'star'>, { picked: Range; shown: Range }> = {
	cratered: { picked: [35, 80], shown: [440, 520] },
	lava: { picked: [45, 100], shown: [440, 520] },
	ice: { picked: [45, 110], shown: [480, 580] },
	dunes: { picked: [60, 130], shown: [500, 620] },
	terran: { picked: [80, 150], shown: [540, 660] },
	gas: { picked: [130, 240], shown: [620, 700] }
};
/** The same for moons, as a share of their planet's size. */
const MOONS: { picked: Range; share: Range } = { picked: [14, 30], share: [0.17, 0.23] };
/** Stations that go around their planet's moon, if it has one, and how big they can be next to it. */
const MOON_STATIONS: { kinds: StationClassId[]; share: number } = {
	kinds: ['ring', 'outpost', 'depot', 'observatory', 'relay'],
	share: 0.8
};
/** How many times the size they're picked at the rocks around a planet are. */
const MOONLET_GROWTH = 3;

/** The least space between things that go around the same middle, with all that's around them. */
const GAP = 100;
/** The least space between planets, whatever is around them, unless there are more than `ROOMY`. */
const PLANET_GAP = 1500;
/** With more planets than this, they're closer together, so that the system doesn't get too big. */
const ROOMY = 4;
/** The least space between a star and its first planet. */
const STAR_GAP = 1000;
/** The least space between a planet and a station around it. */
const NEAR_GAP = 60;
/** The least space between a planet and a moon around it. */
const MOON_GAP = 250;
/** How far out planets start around something that isn't a star or a planet, at least. */
const CLEAR_OF_PHENOMENON = 1100;

const mapped = (value: number, [min, max]: Range, [from, to]: Range) =>
	from + (to - from) * Math.max(0, Math.min(1, (value - min) / (max - min)));

const isWorld = (object: SystemObject): object is Planet =>
	object.kind === 'planet' && object.surface.type !== 'star';

function resize(world: Planet, radius: number): void {
	const { moonlets } = world;
	if (moonlets)
		moonlets.size = Number(
			((moonlets.size * ownRadius(world) * MOONLET_GROWTH) / radius).toFixed(4)
		);
	world.radius = Math.round(radius) * sizeOf(world);
}

/** How far what's in the middle reaches, with a star's own companion and discs. */
function middleReach(middle: SystemObject): number {
	if (middle.kind !== 'planet')
		return Math.max(
			CLEAR_OF_PHENOMENON,
			isCloud(middle) ? shiningRadius(middle) : reachWithCompanion(middle)
		);
	if (middle.surface.type !== 'star') return middle.radius;
	const { disc, discSize, dust, dustSize } = middle.surface;
	return Math.max(
		reachWithCompanion(middle),
		middle.radius * Math.max(disc && discSize, dust && dustSize)
	);
}

/** Things that go around at one speed and never meet, so they can share a distance from the middle. */
interface Lane {
	inner: number;
	outer: number;
	/** How far out the last planet so far gets, without what's around it. */
	edge: number;
	members: SystemObject[];
}

/**
 * Gives a system's planets and moons their size in the game, and moves everything out until nothing
 * passes over anything else. `middle` is what's in the middle as the system's file has it, and
 * `fixed` is what else is in the system.
 *
 * All orbits in a system lean the same way, so this works as if they were seen from above, where
 * they're circles. Objects don't get flatter as an orbit leans, so there they count as wider.
 */
export function spaceOut(
	objects: SystemObject[],
	middle: SystemObject | null,
	pace: (distance: number) => number,
	fixed: SystemObject[] = []
): void {
	const lean = objects.find(({ kind, orbit }) => orbit && kind !== 'phenomenon')?.orbit;
	const { tilt, angle } = lean ?? { tilt: 0, angle: 0 };
	const flat = Math.cos(tilt);
	const wasAt = new Map(objects.map(({ id, orbit }) => [id, orbit?.distance ?? 0]));
	const around = (parent: string | null) =>
		objects
			.filter(({ kind, orbit }) => orbit?.parent === parent && kind !== 'phenomenon')
			.toSorted((one, other) => wasAt.get(one.id)! - wasAt.get(other.id)!);
	const edgeOf = (object: SystemObject) =>
		ownRadius(object) * (object.kind === 'planet' ? (object.rings?.outer ?? 1) : 1);
	const reachOf = (object: SystemObject): number =>
		Math.max(
			edgeOf(object) / flat,
			...around(object.id).map((one) => one.orbit!.distance + reachOf(one))
		);
	const neverMeet = (one: SystemObject, distance: number, other: SystemObject) => {
		const [a, b] = [one.orbit!, other.orbit!];
		if (a.speed !== b.speed || isWorld(one) || isWorld(other)) return false;
		const across = 2 * distance * b.distance * Math.cos(a.start - b.start);
		const between = Math.sqrt(distance ** 2 + b.distance ** 2 - across);
		return between * flat >= one.radius + other.radius + NEAR_GAP;
	};
	/** Moves things out one after another. `first` is how far out one of them can start. */
	function place(items: SystemObject[], first: (item: SystemObject, reach: number) => number) {
		const lanes: Lane[] = [];
		for (const item of items) {
			const reach = reachOf(item);
			const planet = isPlanet(item);
			const edge = edgeOf(item) / flat;
			const past = (lane?: Lane) =>
				Math.ceil(
					Math.max(
						first(item, reach),
						lane ? lane.outer + reach + GAP / flat : 0,
						lane && planet ? lane.edge + edge + planetGap / flat : 0
					)
				);
			const last = lanes.at(-1);
			const beside = past(lanes.at(-2));
			const shares = last?.members.every((other) => neverMeet(item, beside, other));
			const distance = shares ? beside : past(last);
			const lane =
				shares && last
					? last
					: { inner: Infinity, outer: 0, edge: last?.edge ?? -Infinity, members: [] };
			if (lane !== last) lanes.push(lane);
			item.orbit!.distance = distance;
			lane.inner = Math.min(lane.inner, distance - reach);
			lane.outer = Math.max(lane.outer, distance + reach);
			if (planet) lane.edge = distance + edge;
			lane.members.push(item);
		}
		return lanes;
	}

	const worlds = objects.filter(isWorld).filter(({ id }) => id !== middle?.id);
	const hostOf = ({ orbit }: Planet) => worlds.find(({ id }) => id === orbit?.parent);
	const isPlanet = (object: SystemObject) => isWorld(object) && !hostOf(object);
	const planetGap = PLANET_GAP * Math.min(1, ROOMY / worlds.filter(isPlanet).length);
	for (const world of worlds) {
		if (hostOf(world)) continue;
		const { picked, shown } = SIZES[world.surface.type as keyof typeof SIZES];
		resize(world, mapped(ownRadius(world), picked, shown));
	}
	for (const moon of worlds) {
		const host = hostOf(moon);
		if (!host) continue;
		resize(moon, ownRadius(host) * mapped(ownRadius(moon), MOONS.picked, MOONS.share));
		const station = around(host.id).find(
			(one) => one.kind === 'station' && MOON_STATIONS.kinds.includes(one.stationClass)
		);
		if (!station) continue;
		station.orbit!.parent = moon.id;
		station.radius = Math.min(station.radius, Math.round(moon.radius * MOON_STATIONS.share));
	}
	const moonsFirst = worlds.toSorted((one, other) => +!hostOf(one) - +!hostOf(other));
	for (const world of moonsFirst)
		place(around(world.id), (item, reach) =>
			Math.max(
				edgeOf(world) + (around(item.id).length ? reach : ownRadius(item)) + NEAR_GAP,
				isWorld(item)
					? reach + (ownRadius(world) + MOON_GAP) / flat
					: (ownRadius(world) + NEAR_GAP) / flat
			)
		);

	const still = worlds.find(({ orbit }) => !orbit);
	const reach = middle ? middleReach(middle) / flat : still ? reachOf(still) : 0;
	const lanes = place(around(middle?.id ?? null), (item, own) =>
		Math.max(
			reach + own + GAP / flat,
			isPlanet(item) ? reach + (edgeOf(item) + (middle ? STAR_GAP : planetGap)) / flat : 0
		)
	);
	for (const world of lanes.flatMap(({ members }) => members).filter(isWorld)) {
		world.x = world.orbit!.distance;
		world.orbit!.speed = Number(pace(world.x).toFixed(5));
	}

	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const farthest = lanes.at(-1)?.outer ?? reach;
	for (const object of [...objects, ...fixed]) {
		const { x, y, orbit } = object;
		if (object.kind === 'phenomenon' && orbit?.parent === null)
			orbit.distance = Math.max(orbit.distance, Math.ceil(farthest + GAP));
		if (orbit || object.id === middle?.id || (!x && !y)) continue;
		const away = Math.hypot(x * cos + y * sin, (y * cos - x * sin) / flat);
		const room = (object.radius + GAP) / flat;
		let clear = reach ? Math.max(away, reach + room) : away;
		for (const { inner, outer } of lanes)
			if (clear > inner - room && clear < outer + room) clear = outer + room;
		object.x = Math.round((x * clear) / away);
		object.y = Math.round((y * clear) / away);
	}
}
