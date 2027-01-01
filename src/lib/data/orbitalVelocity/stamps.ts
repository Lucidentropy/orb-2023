import type {
	PhenomenonId,
	PilotSave,
	StampId,
	StarStampKind,
	StationClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';
import { REGIONS } from './regions';
import { isNomad } from './shipCareers';
import { starKind } from './stars';
import { pathBetween, STARTING_SYSTEM, SYSTEMS, systemsWithin } from './systems';

/** How many jumps from Home a station has to be to have a stamp. */
export const STAMP_JUMPS = 7;

/** Radii that tell the smallest and largest stars from ordinary ones, in pixels. */
const SIZES = { whiteDwarf: 300, redDwarf: 500, redGiant: 930, blueGiant: 990 };
/** How spotty a red or orange star is before it counts as a giant, and how flat a flattened one is. */
const SPOTTY = 0.3;
const FLAT = 0.1;

export const STAR_STAMPS: Record<StarStampKind, { name: string; about: string }> = {
	yellow: { name: 'Yellow star', about: 'The kind most people grew up under.' },
	orange: { name: 'Orange star', about: 'Cooler than a yellow one, and in no hurry.' },
	red: { name: 'Red star', about: 'As cool as an ordinary star gets.' },
	blue: { name: 'Blue star', about: 'Hot and bright. Bring something for your eyes.' },
	'red-dwarf': { name: 'Red dwarf', about: 'Small and dim. Most stars out there are these.' },
	'white-dwarf': { name: 'White dwarf', about: 'What’s left once a star has burned out.' },
	'red-giant': { name: 'Red giant', about: 'An old star that swelled up.' },
	'blue-giant': { name: 'Blue giant', about: 'Huge, and won’t last long.' },
	double: { name: 'Double star', about: 'Two stars going around each other.' },
	feeding: { name: 'Feeding pair', about: 'One star pulling the gas off another.' },
	flattened: { name: 'Flattened star', about: 'It spins so fast that it bulges.' },
	young: { name: 'Young star', about: 'Still inside the disc it formed from.' },
	dusty: { name: 'Dusty star', about: 'A wide ring of dust, with gaps in it.' },
	nova: { name: 'Nova star', about: 'Quiet, until it goes off.' },
	dimming: { name: 'Dimming star', about: 'Its light drops, and nobody knows why.' },
	'neutron-star': { name: 'Neutron star', about: 'Tiny, heavy and spinning.' },
	'black-hole': { name: 'Black hole', about: 'It was a star once.' },
	microquasar: { name: 'Microquasar', about: 'A black hole that’s a messy eater.' },
	'planetary-nebula': { name: 'Planetary nebula', about: 'A dying star’s last breath.' },
	'lobed-nebula': { name: 'Two-lobed nebula', about: 'A huge star that nearly blew up.' },
	pinwheel: { name: 'Dust pinwheel', about: 'Two hot stars winding up their dust.' },
	remnant: { name: 'Supernova remnant', about: 'The bang was a long time ago.' }
};

const STAR_KINDS = Object.keys(STAR_STAMPS) as StarStampKind[];

const PHENOMENON_STAMPS: PhenomenonId[] = [
	'neutron-star',
	'black-hole',
	'microquasar',
	'planetary-nebula',
	'lobed-nebula',
	'pinwheel',
	'remnant'
];

/** Which star stamp an object is worth, or null if it isn't a star or what's left of one. */
export function starStampOf(object: SystemObject): StarStampKind | null {
	if (object.kind === 'phenomenon')
		return PHENOMENON_STAMPS.includes(object.phenomenon)
			? (object.phenomenon as StarStampKind)
			: null;
	if (object.kind !== 'planet' || object.surface.type !== 'star') return null;
	const { nova, dips, dust, stream, companion, disc, oblate, spots } = object.surface;
	if (nova) return 'nova';
	if (dips) return 'dimming';
	if (dust) return 'dusty';
	if (stream) return 'feeding';
	if (companion) return 'double';
	if (disc) return 'young';
	if (oblate > FLAT) return 'flattened';
	const { radius } = object;
	switch (starKind(object)) {
		case 'Blue star':
		case 'White star':
			return radius < SIZES.whiteDwarf
				? 'white-dwarf'
				: radius >= SIZES.blueGiant
					? 'blue-giant'
					: 'blue';
		case 'Yellow star':
			return 'yellow';
		case 'Orange star':
			return coolStar(radius, spots) ?? 'orange';
		default:
			return coolStar(radius, spots) ?? 'red';
	}
}

function coolStar(radius: number, spots: number): StarStampKind | null {
	if (radius < SIZES.redDwarf) return 'red-dwarf';
	return radius >= SIZES.redGiant && spots >= SPOTTY ? 'red-giant' : null;
}

export interface StationStamp {
	id: StampId;
	name: string;
	system: string;
	stationClass: StationClassId;
	jumps: number;
	/** The part of the map it's in. */
	region: string;
}

const near = new Set(systemsWithin(STARTING_SYSTEM, STAMP_JUMPS - 1));

/** The stations far enough from Home to have a stamp, the closest first. */
export const STATION_STAMPS: StationStamp[] = SYSTEMS.flatMap((system): StationStamp[] => {
	if (near.has(system)) return [];
	const ports = system.objects.flatMap((object) =>
		object.kind === 'station' && object.landable ? [object] : []
	);
	const jumps = ports.length ? pathBetween(STARTING_SYSTEM, system)?.length : 0;
	if (!jumps) return [];
	const region = REGIONS.find(({ systems }) => systems.includes(system.id))?.name;
	return ports.map(({ id, name, stationClass }) => ({
		id: `port:${id}`,
		name,
		system: system.name,
		stationClass,
		jumps,
		region: region ?? 'Deep space'
	}));
}).sort((a, b) => a.jumps - b.jumps);

export const STAR_STAMP_IDS = STAR_KINDS.map((kind): StampId => `star:${kind}`);
export const STAMP_IDS: StampId[] = [...STAR_STAMP_IDS, ...STATION_STAMPS.map(({ id }) => id)];

const known = new Set<string>(STAMP_IDS);
const isStamp = (id: string): id is StampId => known.has(id);

const starsIn = new Map(
	SYSTEMS.map(({ id, objects }) => [
		id,
		objects.flatMap((object): StampId[] => {
			const kind = starStampOf(object);
			return kind ? [`star:${kind}`] : [];
		})
	])
);

export function stampName(id: StampId): string {
	return id.startsWith('star:')
		? STAR_STAMPS[id.slice(5) as StarStampKind].name
		: (STATION_STAMPS.find((stamp) => stamp.id === id)?.name ?? '');
}

/** The stamps there are for being in a system, and for being landed there. */
export function stampsAt(system: string, landed: string | null): StampId[] {
	const port = `port:${landed}`;
	return [...(starsIn.get(system) ?? []), ...(isStamp(port) ? [port] : [])];
}

/** A pilot's save with the stamps for where they are, also in gold if they fly a nomad's ship. */
export function withStamps(save: PilotSave): PilotSave {
	const here = stampsAt(save.system, save.landed);
	const added = (had: PilotSave['stamps']) => {
		const fresh = here.filter((id) => !Object.hasOwn(had, id));
		return fresh.length
			? { ...had, ...Object.fromEntries(fresh.map((id) => [id, save.day])) }
			: had;
	};
	const stamps = added(save.stamps);
	const goldStamps = isNomad(save.ship.shipClass) ? added(save.goldStamps) : save.goldStamps;
	if (stamps === save.stamps && goldStamps === save.goldStamps) return save;
	return { ...save, stamps, goldStamps };
}

/** Tells a pilot about their new stamps and new gold ones in one line. */
export function stampNews(
	fresh: StampId[],
	gold: StampId[],
	{ stamps, goldStamps }: Pick<PilotSave, 'stamps' | 'goldStamps'>
): string {
	const listed = (kind: string, names: string[]) =>
		names.length ? [`New ${kind}${names.length > 1 ? 's' : ''}: ${names.join(', ')}`] : [];
	const count = `You have ${Object.keys(stamps).length} of ${STAMP_IDS.length}`;
	return [
		...listed(
			'stamp',
			fresh.map((id) => stampName(id) + (gold.includes(id) ? ' (Nomad too)' : ''))
		),
		...listed('Nomad stamp', gold.filter((id) => !fresh.includes(id)).map(stampName)),
		gold.length ? `${count}, and ${Object.keys(goldStamps).length} Nomad` : count
	].join('. ');
}

/** Reads stamps, each with the day the pilot got it. */
export function readStampDays(value: unknown): PilotSave['stamps'] {
	const stamps: PilotSave['stamps'] = {};
	if (isObject(value))
		for (const [id, day] of Object.entries(value))
			if (isStamp(id) && typeof day === 'number' && Number.isFinite(day) && day >= 0)
				stamps[id] = Math.floor(day);
	return stamps;
}

/** Reads the stamps in a save, with those for places the pilot is known to have been to. */
export function readStamps(
	value: unknown,
	{ visited, landed, lastPort }: Pick<PilotSave, 'visited' | 'landed' | 'lastPort'>
): PilotSave['stamps'] {
	const stamps = readStampDays(value);
	const been = [
		...visited.flatMap((system) => stampsAt(system, null)),
		...stampsAt('', landed),
		...stampsAt('', lastPort.port)
	];
	for (const id of been) stamps[id] ??= 0;
	return stamps;
}
