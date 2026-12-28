import { hashText } from '$lib/orbitalVelocity/random';
import type {
	FactionId,
	Jamming,
	LockKind,
	ShipClassId,
	Weapon,
	WeaponId
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { SHIPS } from './ships';
import { temperamentOf } from './temperaments';

export const LOCK_KINDS: LockKind[] = ['heat', 'radar', 'wake', 'field'];

export const LOCK_NAMES: Record<LockKind, string> = {
	heat: 'Heat seeking',
	radar: 'Radar guided',
	wake: 'Wake following',
	field: 'Field homing'
};

/** What each guided weapon follows. Any that isn't listed follows heat. */
const LOCKS: Partial<Record<WeaponId, LockKind>> = {
	stiletto: 'radar',
	swarm: 'radar',
	deluge: 'radar',
	javelin: 'radar',
	breaker: 'radar',
	torpedo: 'wake',
	'heavy-torpedo': 'wake',
	'cruise-missile': 'wake',
	'emp-torpedo': 'field',
	'disabling-torpedo': 'field',
	'emp-missile': 'field',
	snare: 'field',
	anchor: 'field'
};

export const lockOf = (weapon: Weapon): LockKind => LOCKS[weapon.id] ?? 'heat';

export const JAMMING = {
	/** How close a missile has to be for a jammer to reach it, in pixels. */
	reach: 760,
	/** Times a second a jammer at full strength shakes a missile off. */
	rate: 1.6,
	/** Seconds a missile flies blind once it has lost its target, and how hard it veers, in radians a second. */
	seconds: 1.1,
	veer: 1.5,
	/** The most one ship's jammers add up to against one kind. */
	most: 0.9
};

/** Two jammers against the same kind, working together. */
export function jamTogether(a: Jamming, b: Jamming): Jamming {
	const all: Jamming = { ...a };
	for (const kind of LOCK_KINDS) {
		const both = 1 - (1 - (a[kind] ?? 0)) * (1 - (b[kind] ?? 0));
		if (both) all[kind] = Math.min(JAMMING.most, both);
	}
	return all;
}

/** The share of ships nobody is playing that carry a jammer, by who they fly for, from this tier up. */
const NPC_JAMMERS = { lawful: 0.4, pirates: 0.2, tier: 3, strength: 0.5 };
/** Ships this large all jam everything a little. */
const CAPITAL = { tier: 5, strength: 0.3 };

/** What a ship nobody is playing jams. The same ships do every time. */
export function npcJamming(
	id: string,
	shipClass: ShipClassId,
	faction?: FactionId | null
): Jamming {
	const { tier } = SHIPS[shipClass];
	if (!faction) return {};
	const built =
		temperamentOf(SHIPS[shipClass], faction).id === 'warship' ? FACTIONS[faction].law.jam : {};
	if (tier < NPC_JAMMERS.tier) return built;
	const roll = hashText(`jam:${id}`);
	const share = faction === 'pirates' ? NPC_JAMMERS.pirates : NPC_JAMMERS.lawful;
	const own: Jamming =
		(roll % 1000) / 1000 < share
			? { [LOCK_KINDS[(roll >>> 10) % LOCK_KINDS.length]]: NPC_JAMMERS.strength }
			: {};
	const fitted = jamTogether(built, own);
	if (tier < CAPITAL.tier) return fitted;
	const suite = Object.fromEntries(LOCK_KINDS.map((kind) => [kind, CAPITAL.strength]));
	return jamTogether(fitted, suite);
}

/** What a ship jams, in words, or nothing if it doesn't. */
export function jammingText(jam: Jamming): string {
	const kinds = LOCK_KINDS.filter((kind) => jam[kind]);
	if (!kinds.length) return '';
	return kinds.length === LOCK_KINDS.length ? 'Jams missiles' : `Jams ${kinds.join(', ')}`;
}
