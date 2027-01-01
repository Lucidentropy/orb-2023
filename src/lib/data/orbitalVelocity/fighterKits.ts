import type { OutfitId, ShipClassId, WeaponId } from '$lib/types/orbitalVelocity';

export type FighterSpecial = 'burst' | 'fan' | 'cloak' | 'antiwarp';
export type FighterDefense = 'repel' | 'decoy';
export type FighterAbility = 'bomb' | FighterSpecial | FighterDefense | 'rocket' | 'portal';

export interface FighterKit {
	bolt: 'yellow-bolt' | 'blue-bolt';
	guns: 1 | 2;
	reload: number;
	boltSpeed: number;
	bomb?: 'slow-bomb' | 'fast-bomb' | 'emp-bomb';
	mine?: 'cockpit-mine' | 'cockpit-emp-mine';
	special?: FighterSpecial;
	defense?: FighterDefense;
	rockets: number;
}

const SLOW = 800;
const MEDIUM = 1000;
const FAST = 1500;

export const FIGHTER_KITS: Partial<Record<ShipClassId, FighterKit>> = {
	bobcat: { bolt: 'yellow-bolt', guns: 2, reload: 0.5, boltSpeed: MEDIUM, rockets: 4 },
	zenith: {
		bolt: 'blue-bolt',
		guns: 2,
		reload: 0.65,
		boltSpeed: MEDIUM,
		special: 'fan',
		defense: 'repel',
		rockets: 5
	},
	sledge: {
		bolt: 'yellow-bolt',
		guns: 2,
		reload: 0.8,
		boltSpeed: SLOW,
		bomb: 'fast-bomb',
		mine: 'cockpit-mine',
		special: 'burst',
		rockets: 4
	},
	kraken: {
		bolt: 'blue-bolt',
		guns: 1,
		reload: 0.2,
		boltSpeed: FAST,
		bomb: 'emp-bomb',
		mine: 'cockpit-emp-mine',
		special: 'cloak',
		defense: 'decoy',
		rockets: 4
	},
	fighter: { bolt: 'yellow-bolt', guns: 2, reload: 0.5, boltSpeed: SLOW, rockets: 4 },
	'heavy-fighter': {
		bolt: 'blue-bolt',
		guns: 2,
		reload: 0.5,
		boltSpeed: MEDIUM,
		special: 'fan',
		defense: 'repel',
		rockets: 5
	},
	gunboat: {
		bolt: 'blue-bolt',
		guns: 2,
		reload: 0.35,
		boltSpeed: MEDIUM,
		bomb: 'emp-bomb',
		mine: 'cockpit-emp-mine',
		special: 'antiwarp',
		rockets: 4
	},
	doorstop: {
		bolt: 'yellow-bolt',
		guns: 2,
		reload: 0.8,
		boltSpeed: SLOW,
		bomb: 'slow-bomb',
		mine: 'cockpit-mine',
		special: 'burst',
		rockets: 4
	}
};

export const kitOf = (id: ShipClassId): FighterKit | undefined => FIGHTER_KITS[id];

export const KIT_SHIPS = Object.keys(FIGHTER_KITS) as ShipClassId[];

const FIRED: Partial<Record<FighterAbility, OutfitId & WeaponId>> = {
	burst: 'burst',
	fan: 'blue-fan',
	antiwarp: 'antiwarp',
	repel: 'repel',
	decoy: 'decoy'
};

export const kitLaunchers = ({ bomb, mine, special, defense }: FighterKit): (OutfitId & WeaponId)[] =>
	[bomb, mine, special && FIRED[special], defense && FIRED[defense]].flatMap((id) =>
		id ? [id] : []
	);

export const abilityAt = (kit: FighterKit): (FighterAbility | null)[] => [
	kit.bomb ? 'bomb' : null,
	kit.special ?? null,
	kit.defense ?? null,
	'rocket',
	'portal'
];

export const kitCharges = ({ special, defense, rockets }: FighterKit) => ({
	burst: special === 'burst' ? 1 : 0,
	repel: defense === 'repel' ? 1 : 0,
	decoy: defense === 'decoy' ? 1 : 0,
	rocket: rockets,
	portal: 1
});

export type ChargedAbility = keyof ReturnType<typeof kitCharges>;

export const ABILITIES: Record<FighterAbility, { name: string; about: string }> = {
	bomb: {
		name: 'Bomb',
		about: 'Tap for a bomb, hold for a mine. Both run on energy.'
	},
	burst: {
		name: 'Burst',
		about: 'Throws a ring of bullets out in every direction, live a moment after they leave.'
	},
	fan: {
		name: 'Multi-fire',
		about: 'Switches the guns between two bullets ahead and three in a fan, which costs more energy.'
	},
	cloak: {
		name: 'Cloak',
		about: 'Hides the ship while the energy lasts. Firing gives you away.'
	},
	antiwarp: {
		name: 'Antiwarp',
		about: 'Keeps every ship nearby from jumping out while it runs, and eats energy.'
	},
	repel: {
		name: 'Repel',
		about: 'Shoves ships, bullets and missiles away from you. Big ships hardly notice.'
	},
	decoy: {
		name: 'Decoy',
		about: 'Leaves a copy of your ship behind that draws fire for a few seconds.'
	},
	rocket: {
		name: 'Rocket',
		about: 'A short burst of speed well past what the engines can do. It costs no energy.'
	},
	portal: {
		name: 'Portal',
		about: 'Marks a spot. Press again within a minute and a half to be back there.'
	}
};

export const BOLT_NAMES: Record<FighterKit['bolt'], string> = {
	'yellow-bolt': 'yellow',
	'blue-bolt': 'blue'
};

export const gunsText = ({ bolt, guns }: FighterKit): string =>
	guns === 2 ? `Two ${BOLT_NAMES[bolt]} bullets a shot` : `One ${BOLT_NAMES[bolt]} bullet a shot`;

/** What each key does, as label and value pairs. */
export const keysOf = (kit: FighterKit): [string, string][] => [
	['Space', gunsText(kit)],
	...abilityAt(kit).flatMap((id, i): [string, string][] =>
		id ? [[`Key ${i + 1}`, `${ABILITIES[id].name}. ${ABILITIES[id].about}`]] : []
	)
];
