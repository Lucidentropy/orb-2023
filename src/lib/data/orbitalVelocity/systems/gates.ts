import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { Gateway, SystemObject } from '$lib/types/orbitalVelocity';
import { placePhenomenon } from '../phenomena';
import { rocksAt } from '../regions';
import { placeStation } from '../stations';
import { charted, GALAXY, offering, placeOf, type NetworkId } from './galaxy';
import type { SystemRecipe } from './generate';

/** Networks that open with a license, and the hypergates that anyone can use. */
type GateNetwork = Exclude<NetworkId, 'mail' | 'wormhole' | 'adrift'>;

interface NetworkEnds {
	/** The end of its objects' IDs. */
	suffix: string;
	name: (system: string) => string;
	description: string;
	/** Roughly where its ends are in a system. */
	x: number;
	y: number;
	wormhole?: boolean;
}

const ENDS: Record<GateNetwork, NetworkEnds> = {
	gate: {
		suffix: 'gate',
		name: (system) => `${system} Gate`,
		description: 'A hypergate. Anyone can use it, so expect a queue.',
		x: 3300,
		y: -2500
	},
	freight: {
		suffix: 'freight',
		name: (system) => `${system} Freight Gate`,
		description:
			'One of Tally Mercantile’s own gates. It only opens for haulers with Tally’s freight license.',
		x: -3300,
		y: -2700
	},
	navy: {
		suffix: 'navy',
		name: (system) => `${system} Fleet Gate`,
		description: 'A navy gate. It only opens for pilots with a Bastion commission.',
		x: 3300,
		y: 2700
	},
	science: {
		suffix: 'survey',
		name: (system) => `${system} Survey Gate`,
		description:
			'Farcall’s own gate, for getting to the edge of the map without crossing all of it. It only opens with a research pass.',
		x: -3400,
		y: 2600
	},
	pirate: {
		suffix: 'tunnel',
		name: (system) => `${system} Tunnel`,
		description:
			'A wormhole that pirates hold open for themselves. Someone listens in at the other end, and only lets in ships with a Gutter pass.',
		x: -3200,
		y: -3000,
		wormhole: true
	}
};

/** Gates that were here before the rest have IDs that saves and system files use. */
const OLD_GATES: Record<string, string> = { home: 'orb-gate' };

const endIn = (network: GateNetwork, system: string): string =>
	(network === 'gate' && OLD_GATES[system]) || `${system}-${ENDS[network].suffix}`;

/** Where a system's end of a network leads. */
function linkedFrom(network: GateNetwork, system: string): Gateway[] {
	return GALAXY.networks[network].flatMap(([a, b]) => {
		const other = a === system ? b : b === system ? a : null;
		return other ? [{ system: other, object: endIn(network, other) }] : [];
	});
}

/** The IDs of every end of a network, for the license that opens them. */
export const endsOf = (network: GateNetwork): string[] =>
	[...new Set(GALAXY.networks[network].flat())].map((system) => endIn(network, system));

/** Where a system's hypergate leads. With more than one other end, the pilot picks, as in EV Nova. */
export function hypergate(system: string): { gateway: Gateway; gates: Gateway[] } {
	const [gateway, ...gates] = linkedFrom('gate', system);
	return { gateway, gates };
}

/** The ends of networks in a system, other than those in `placed`, which are placed in code. */
export function gatewaysIn(system: string, placed: SystemObject[] = []): SystemObject[] {
	const { name } = placeOf(system);
	return (Object.keys(ENDS) as GateNetwork[]).flatMap((network) => {
		const [gateway, ...gates] = linkedFrom(network, system);
		const id = endIn(network, system);
		if (!gateway || placed.some((object) => object.id === id)) return [];
		const end = ENDS[network];
		const random = seededRandom(hashText(id));
		const place = {
			name: end.name(name),
			description: end.description,
			x: Math.round(end.x + (random() - 0.5) * 700),
			y: Math.round(end.y + (random() - 0.5) * 700),
			gateway,
			gates
		};
		return [
			end.wormhole
				? placePhenomenon(id, { ...place, radius: 85, look: { phenomenon: 'wormhole' } })
				: placeStation('gate', { id, ...place })
		];
	});
}

/** Fills in what the map says about a system that's made from a recipe in code. */
export function onMap(
	recipe: Omit<SystemRecipe, 'name' | 'map' | 'links' | 'asteroids'>
): SystemRecipe {
	const { id, rocks, extras = [] } = recipe;
	const place = placeOf(id);
	const system = charted(id);
	const posts = (system?.posts ?? []).map(({ kind, name, about, offers }) =>
		offering(
			placeStation(kind, {
				id: `${id}-${kind}`,
				name,
				...(about ? { description: about } : {}),
				x: 1200,
				y: -4300
			}),
			offers
		)
	);
	return {
		...recipe,
		...place,
		asteroids: system?.rocks ?? 'none',
		rocks: system?.rockKind ?? rocksAt(place.map.x, place.map.y) ?? rocks,
		ports: system?.ports,
		changes: system?.changes,
		extras: [...extras, ...posts, ...gatewaysIn(id, extras)]
	};
}
