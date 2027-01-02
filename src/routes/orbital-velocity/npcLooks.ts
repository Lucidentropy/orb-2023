import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { paintedWith, pickLivery } from '$lib/data/orbitalVelocity/palettes';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type { CareerId, FactionId, LinearColor, ShipClass, ShipLook } from '$lib/types/orbitalVelocity';
import { randomShipLook } from './randomize';

export interface NpcLook {
	look: ShipLook;
	/** The color of its markings, when its livery sets one. */
	marking: LinearColor | null;
}

/** A ship dressed up for a picture: as an NPC might fly it, or as its class looks, and how full. */
export interface ShownAs {
	variation: NpcLook | null;
	full: number;
}

const seedOf = (text: string) =>
	[...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261);

/** The dirtiest ships of each career get, from 0 to 1. */
const DIRTIEST: Record<CareerId, number> = {
	nomad: 0.5,
	miner: 0.85,
	trader: 0.5,
	'freight-baron': 0.5,
	passengers: 0.14,
	explorer: 0.3,
	freelancer: 0.35,
	'fighter-pilot': 0.35,
	'patrol-captain': 0.2,
	commander: 0.3,
	'fleet-captain': 0.2
};
const DIRTIEST_OTHER = 0.35;

/** How dirty it is and where: from its class's own wear up. Most stay near that, but miners and workboats don't. */
function grimeOf(
	{ look, career, portWorkboat }: ShipClass,
	id: string
): Pick<ShipLook, 'wear' | 'seed'> {
	const random = seededRandom(seedOf(`grime:${id}`));
	const [roll, place] = [random(), random()];
	const seed = 1 + Math.floor(place * 999);
	if (portWorkboat) return { wear: 0.1 + 0.9 * roll ** 0.7, seed };
	const most = Math.max(look.wear, career ? DIRTIEST[career] : DIRTIEST_OTHER);
	const share = career === 'miner' ? roll : roll ** 2;
	return { wear: look.wear + (most - look.wear) * share, seed };
}

/**
 * How a ship that nobody is playing looks, the same for everyone: its faction's livery if it takes
 * one, else random colors if its class allows them, else its class's own. Special ships always look
 * like their class. A `plain` ship is part of a fleet, which all wear one livery and otherwise look
 * just like their class, but for what they carry and how dirty they are.
 */
export function npcLook(
	ship: ShipClass,
	id: string,
	faction?: FactionId | null,
	plain = false
): NpcLook {
	if (ship.special) return { look: ship.look, marking: null };
	const usual = { ...ship.look, ...grimeOf(ship, id) };
	const random = randomShipLook(
		{ ...ship, look: usual },
		seededRandom(Number(id.replace(/\D/g, '')))
	);
	const { capacity } = ship.model;
	const load = [capacity?.detail, capacity?.mix].flatMap((key) =>
		key ? [[key, random.details[key]]] : []
	);
	const details = plain ? { ...ship.look.details, ...Object.fromEntries(load) } : random.details;
	const owner = faction ? FACTIONS[faction] : null;
	if (owner?.liveries.length && ship.flags.takesLivery) {
		const choice = seededRandom(seedOf(plain ? owner.id : `${owner.id}:${id}`));
		const livery = pickLivery(owner.liveries, choice)!;
		const { colors, marking } = paintedWith(ship.look.colors, livery, owner);
		return { look: { ...usual, colors, details }, marking };
	}
	if (!plain && ship.flags.allowRandomPalette) return { look: random, marking: null };
	return { look: { ...usual, details }, marking: null };
}
