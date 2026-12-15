// The base game's three armors, from ArmorData.cs: PlayerData larmor, marmor and harmor, their
// $DamageScale entries, $ItemMax weapon bans and $MaxWeapons.

export type ArmorName = 'light' | 'medium' | 'heavy';

/** The damage types of what bots and turrets fire (baseProjData.cs). */
export type DamageType = 'explosion' | 'bullet' | 'blaster' | 'energy';

/** Every weapon an armor can buy in the base game (item.cs). */
export type ItemName =
	| 'blaster'
	| 'chaingun'
	| 'disc'
	| 'grenade-launcher'
	| 'mortar'
	| 'plasma'
	| 'laser-rifle'
	| 'elf'
	| 'targeting-laser';

export type Armor = {
	/** The shape the scene draws, before its team skin. */
	model: 'larmor' | 'marmor' | 'harmor';
	maxDamage: number;
	maxEnergy: number;
	forward: number;
	backward: number;
	side: number;
	/** groundForce / mass. */
	groundAccel: number;
	/** jetForce / mass. */
	jetAccel: number;
	/** jetEnergyDrain, per game tick. */
	jetDrain: number;
	maxJetForward: number;
	/** $DamageScale for each damage type. */
	damageScale: Record<DamageType, number>;
	maxWeapons: number;
	/** The weapons its $ItemMax allows. */
	weapons: ItemName[];
};

const ALL_WEAPONS: ItemName[] = [
	'blaster',
	'chaingun',
	'disc',
	'grenade-launcher',
	'mortar',
	'plasma',
	'laser-rifle',
	'elf',
	'targeting-laser'
];
const without = (...banned: ItemName[]) => ALL_WEAPONS.filter((w) => !banned.includes(w));

export const ARMORS: Record<ArmorName, Armor> = {
	light: {
		model: 'larmor',
		maxDamage: 0.66,
		maxEnergy: 60,
		forward: 11,
		backward: 10,
		side: 10,
		groundAccel: (40 * 9) / 9,
		jetAccel: 236 / 9,
		jetDrain: 0.8,
		maxJetForward: 22,
		damageScale: { explosion: 1.0, bullet: 1.2, blaster: 1.3, energy: 1.3 },
		maxWeapons: 3,
		weapons: without('mortar')
	},
	medium: {
		model: 'marmor',
		maxDamage: 1.0,
		maxEnergy: 80,
		forward: 8,
		backward: 7,
		side: 7,
		groundAccel: (35 * 13) / 13,
		jetAccel: 320 / 13,
		jetDrain: 1.0,
		maxJetForward: 17,
		damageScale: { explosion: 1.0, bullet: 1.0, blaster: 1.0, energy: 1.0 },
		maxWeapons: 4,
		weapons: without('mortar', 'laser-rifle')
	},
	heavy: {
		model: 'harmor',
		maxDamage: 1.32,
		maxEnergy: 110,
		forward: 5,
		backward: 4,
		side: 4,
		groundAccel: (35 * 18) / 18,
		jetAccel: 385 / 18,
		jetDrain: 1.1,
		maxJetForward: 12,
		damageScale: { explosion: 0.6, bullet: 0.6, blaster: 0.7, energy: 0.7 },
		maxWeapons: 5,
		weapons: without('laser-rifle')
	}
};

/**
 * A random armor, and a random loadout of as many weapons as it may carry from those it may use,
 * with at least one of `fireable` so it can fight.
 */
export function randomKit(fireable: readonly ItemName[]): {
	armor: ArmorName;
	loadout: ItemName[];
} {
	const names = Object.keys(ARMORS) as ArmorName[];
	const armor = names[Math.floor(Math.random() * names.length)];
	const { weapons, maxWeapons } = ARMORS[armor];
	const loadout = [...weapons].sort(() => Math.random() - 0.5).slice(0, maxWeapons);
	if (!loadout.some((w) => fireable.includes(w)))
		loadout[loadout.length - 1] = fireable[Math.floor(Math.random() * fireable.length)];
	return { armor, loadout };
}
