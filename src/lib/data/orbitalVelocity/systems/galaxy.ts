import type {
	AsteroidSetupId,
	FactionId,
	LinearColor,
	PlanetFeatures,
	StarSystem,
	StationClassId,
	SystemObject,
	TradeGoodId
} from '$lib/types/orbitalVelocity';
import type { AsteroidAmount } from '../asteroids';
import type { EVERY_LOOK } from '../planets';
import saved from './galaxy.json';
import layout from './systemMap.json';

/** What a port can have. One without any is somewhere to land and nothing else. */
export type PortOffer = 'shipyard' | 'outfitter' | 'mail' | 'bar' | 'big-market' | 'small-market';

export type StarKind =
	| 'redDwarf'
	| 'orange'
	| 'yellow'
	| 'yellowWhite'
	| 'white'
	| 'blue'
	| 'yellowGiant'
	| 'orangeGiant'
	| 'redGiant'
	| 'blueGiant'
	| 'flattened'
	| 'whiteDwarf'
	| 'whiteAndDwarf'
	| 'pair'
	| 'orangePair'
	| 'twins'
	| 'feedingPair'
	| 'nova'
	| 'dimming'
	| 'young'
	| 'dusty'
	| 'neutron'
	| 'magnetar'
	| 'blackHole'
	| 'microquasar'
	| 'planetaryNebula'
	| 'lobedNebula'
	| 'pinwheel'
	/** Nothing that shines. The first of its worlds, if it has any, is in the middle. */
	| 'none';

export interface ChartedWorld {
	name: string;
	look: keyof typeof EVERY_LOOK;
	about?: string;
	reference?: string;
	cities?: boolean;
	/** Nobody can land there. */
	closed?: boolean;
	offers?: PortOffer[];
	sells?: TradeGoodId[];
	/** Colors a gas giant in place of its look's own. */
	tint?: LinearColor;
	/** Much wider than usual, or the widest there are. */
	rings?: 'wide' | 'great';
	broken?: Pick<PlanetFeatures, 'broken' | 'debris' | 'embers'>;
}

export interface ChartedPost {
	kind: StationClassId;
	name: string;
	about?: string;
	offers?: PortOffer[];
	sells?: TradeGoodId[];
	faction?: FactionId;
	/** The standing a pilot needs with whoever runs it to land. */
	standing?: number;
	/** Nobody can land there. */
	closed?: boolean;
	/** The number of the world it circles, from the star out. */
	around?: number;
	/** Where it stays, for one that isn't in orbit. */
	x?: number;
	y?: number;
}

/** One with a standing is open to pilots who have it, also where every other port is closed. */
export interface PortChange extends Partial<Pick<ChartedPost, 'about' | 'faction' | 'standing'>> {
	/** Makes it another kind of station, in the same place and with the same name. */
	kind?: StationClassId;
}

/** A system on the map. Those made from a recipe in code only have where they are and what their ports offer here. */
export interface ChartedSystem
	extends Pick<StarSystem, 'id' | 'name' | 'map' | 'links' | 'faction' | 'reference'> {
	/** The ID of its region. */
	region: string;
	/** In the game, but nobody can find it or get there yet. */
	undiscovered?: boolean;
	rocks: AsteroidAmount;
	/** The kind of rocks, in place of those of the map's rock zone. */
	rockKind?: AsteroidSetupId;
	seed?: number;
	star?: StarKind;
	/** Describes what's in the middle. */
	about?: string;
	/** From the closest to the star to the farthest. */
	worlds?: ChartedWorld[];
	posts?: ChartedPost[];
	/** What ports made from a recipe offer, by their IDs. */
	ports?: Record<string, PortOffer[]>;
	/** What's different about ports made from a recipe, by their IDs. */
	changes?: Record<string, PortChange>;
	comet?: boolean;
	/** How many dead ships drift there. */
	wrecks?: number;
	air?: 'thick' | 'pale' | 'odd';
}

export type NetworkId =
	| 'gate'
	| 'freight'
	| 'navy'
	| 'science'
	| 'mail'
	| 'pirate'
	| 'wormhole'
	| 'adrift';

interface Galaxy {
	/** Pairs of systems whose gates or wormholes lead to each other. */
	networks: Record<NetworkId, [string, string][]>;
	systems: ChartedSystem[];
}

/** What the map in the Codex can change about a system. */
export type SystemEdit = Partial<
	Pick<ChartedSystem, 'name' | 'map' | 'links' | 'region' | 'faction' | 'reference' | 'rocks'>
>;

const { edits, removed, added } = layout as {
	edits: Record<string, SystemEdit>;
	removed: string[];
	added: { id: string; region?: string }[];
};

/** The map: where every system is, whose it is and what links it to the rest, with the Codex's edits. */
export const GALAXY: Galaxy = {
	networks: saved.networks as unknown as Galaxy['networks'],
	systems: (saved.systems as unknown as ChartedSystem[])
		.filter(({ id }) => !removed.includes(id))
		.map((system) => (edits[system.id] ? { ...system, ...edits[system.id] } : system))
};

const byId = new Map(GALAXY.systems.map((system) => [system.id, system]));

/** What the map says about a system. */
export const charted = (id: string): ChartedSystem | null => byId.get(id) ?? null;

/** A system's place on the map, for one that's made in code. */
export function placeOf(
	id: string
): Pick<StarSystem, 'id' | 'name' | 'map' | 'links' | 'faction' | 'reference'> {
	const { name = id, map = { x: 0, y: 0 }, links = [], faction, reference } = charted(id) ?? {};
	return { id, name, map, links, ...(faction && { faction }), ...(reference && { reference }) };
}

/** The systems in a region that can be found. */
export const membersOf = (region: string): string[] =>
	[...GALAXY.systems.filter(({ undiscovered }) => !undiscovered), ...added]
		.filter((system) => system.region === region)
		.map(({ id }) => id);

/** Sets a port up with only what it offers. */
export function offering<T extends SystemObject>(port: T, offers: PortOffer[] = []): T {
	const has = (offer: PortOffer) => offers.includes(offer);
	return {
		...port,
		shipyard: has('shipyard'),
		outfitter: has('outfitter'),
		postOffice: has('mail'),
		quiet: !has('bar'),
		market: has('big-market') ? 'big' : has('small-market') ? 'small' : 'none'
	};
}
