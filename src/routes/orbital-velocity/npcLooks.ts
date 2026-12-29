import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { paintedWith, pickLivery } from '$lib/data/orbitalVelocity/palettes';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type { FactionId, LinearColor, ShipClass, ShipLook } from '$lib/types/orbitalVelocity';
import { randomShipLook } from './randomize';

export interface NpcLook {
	look: ShipLook;
	/** The color of its markings, when its livery sets one. */
	marking: LinearColor | null;
}

const seedOf = (text: string) =>
	[...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261);

/**
 * How a ship that nobody is playing looks, the same for everyone: its faction's livery if it takes
 * one, else random colors if its class allows them, else its class's own. Special ships always look
 * like their class. A `plain` ship is part of a fleet, which all wear one livery and otherwise look
 * just like their class, but for what they carry.
 */
export function npcLook(
	ship: ShipClass,
	id: string,
	faction?: FactionId | null,
	plain = false
): NpcLook {
	if (ship.special) return { look: ship.look, marking: null };
	const random = randomShipLook(ship, seededRandom(Number(id.replace(/\D/g, ''))));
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
		return { look: { ...ship.look, colors, details }, marking };
	}
	if (!plain && ship.flags.allowRandomPalette) return { look: random, marking: null };
	return { look: { ...ship.look, details }, marking: null };
}
