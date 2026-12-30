import type {
	MissionOffer,
	OutfitId,
	ShipClassId,
	Spare,
	StarSystem,
	WeaponEditionId
} from '$lib/types/orbitalVelocity';
import { fitRandom, npcFit } from './loadouts';
import { offerOf, pick, placeAt, portsWithin } from './missions';
import { OUTFITS } from './outfits';
import { WEAPONS } from './weapons';
import { roamersAt, type RoamerPlace } from './roamers';
import { comesOff } from './spares';
import { findSystem, STARTING_SYSTEM } from './systems';

/** An elite captain: a travelling pilot whose ship, an elite ship, takes two or more players to bring down. */
export interface Elite {
	/** ID of one of the travelling pilots. */
	pilot: string;
	/** How many times more it takes to bring down than any other ship of its class. */
	toughness: number;
	/** How many times harder its shots hit, which one player can't stand up to for long. */
	might: number;
	/** What everyone who helped to bring it down is owed, in credits. */
	bounty: number;
	/** How many of its weapons are left adrift when it breaks up. */
	drops: number;
}

export const ELITES: Elite[] = [
	{ pilot: 'admiral-merrow', toughness: 4, might: 2.5, bounty: 900_000, drops: 4 }
];

export const ELITE = {
	/** Seconds until one that was brought down is back. */
	rest: 2 * 3600,
	/** Seconds from when it loses its power until it breaks up. */
	meltdown: 10,
	/** How many jumps away the port that pays the bounty can be. */
	reach: 6,
	/** The chance that one of the weapons it drops is a tractor beam that pulls ships. */
	beam: 0.2
};

/** The least a weapon it drops costs without its edition, so that nobody gets a point defense gun for their trouble. */
const DROPS_FROM = 75_000;
/** What its weapons can be, all of it better than ports sell. The first one it drops is always custom. */
const DROPS: WeaponEditionId[] = ['gold', 'military', 'military', 'experimental', 'experimental'];

const SHIP_BEAMS: OutfitId[] = ['tractor-beam-b', 'tractor-turret-b'];

/** What the clock alone doesn't tell about elites, by pilot: where a fight keeps one, or until when it's gone. */
export type ElitesAway = Record<string, { system: string } | { until: number }>;

/** Where a travelling pilot is, and whether it's an elite captain that someone is fighting. */
export interface Traveller extends RoamerPlace {
	fighting?: boolean;
}

export const eliteOf = (pilot: string | undefined): Elite | undefined =>
	ELITES.find((one) => one.pilot === pilot);

/** Where the travelling pilots are, or only the elites, with what the server says about those. */
export function travellersAt(now: number, away: ElitesAway, all: boolean): Traveller[] {
	return roamersAt(now).flatMap((place) => {
		const { id } = place.roamer.pilot;
		if (!eliteOf(id)) return all ? [place] : [];
		const known = away[id];
		if (!known) return [place];
		if ('until' in known) return known.until > now ? [] : [place];
		const system = findSystem(known.system);
		return system ? [{ ...place, system, next: null, phase: 'staying', fighting: true }] : [];
	});
}

/** The mission that pays a pilot their bounty, at the port closest to where the ship was brought down. */
export function bountyFor(
	{ pilot, bounty }: Elite,
	name: string,
	system: StarSystem,
	now: number
): MissionOffer {
	const [near] = [
		...portsWithin(system, null, ELITE.reach),
		...portsWithin(STARTING_SYSTEM, null, 0)
	];
	const { port, system: there, jumps } = near;
	return offerOf({
		id: `elite:${pilot}:${now}`,
		kind: 'bounty',
		title: `Collect the bounty on ${name}`,
		description: `You helped bring down ${name}. ${port.name} in the ${there.name} system has your share, and all you have to do is turn up and sign for it.`,
		done: `The clerk plays your recording of ${name}’s last fight twice, once for the paperwork, and counts out your share.`,
		from: placeAt(near),
		to: placeAt(near),
		pay: bounty,
		jumps,
		canAbort: false
	});
}

/**
 * The weapons one leaves adrift, the better ones off its own hardpoints and in better editions than
 * ports sell. Now and then the last is a tractor beam that pulls ships, which is only found here.
 */
export function dropsOf({ drops }: Elite, id: string, shipClass: ShipClassId): Spare[] {
	const own = npcFit(shipClass, fitRandom(id)).mounts.flatMap((outfit) =>
		outfit &&
		outfit !== 'tractor-turret' &&
		outfit !== 'tractor-turret-b' &&
		!WEAPONS[OUTFITS[outfit].weapon!].salvage &&
		comesOff(OUTFITS[outfit]) &&
		OUTFITS[outfit].price >= DROPS_FROM
			? [outfit]
			: []
	);
	const weapons = [...new Set(own)];
	if (!weapons.length) return [];
	const beam = Math.random() < ELITE.beam;
	return Array.from({ length: drops }, (_, i) => ({
		id: pick(Math.random, beam && i === drops - 1 ? SHIP_BEAMS : weapons),
		edition: i ? pick(Math.random, DROPS) : 'gold'
	}));
}
