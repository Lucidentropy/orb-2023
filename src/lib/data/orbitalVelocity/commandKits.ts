import type { ShipClassId } from '$lib/types/orbitalVelocity';

export type CommandAbility = 'artillery' | 'broadside' | 'drones' | 'escorts';

export interface CommandKit {
	/** What keys 1 to 4 order, in place of secondaries. */
	abilities: readonly CommandAbility[];
	/** Whether its radar shows every ship in the system that isn't hiding. */
	seesAll: boolean;
}

/** The ships that are commanded from a grid, where others fire their guns. */
const COMMAND_KITS: Partial<Record<ShipClassId, CommandKit>> = {
	breakwater: { abilities: ['artillery', 'broadside', 'drones', 'escorts'], seesAll: true }
};

export const commandKitOf = (id: ShipClassId): CommandKit | undefined => COMMAND_KITS[id];

export const COMMAND_ABILITIES: Record<
	CommandAbility,
	{ name: string; about: string; tone: string }
> = {
	artillery: {
		name: 'Artillery',
		about: 'Click inside an arc to drop a salvo on that spot. Right-click turns the ship',
		tone: '#ffc22e'
	},
	broadside: {
		name: 'Broadside',
		about: 'Click a side to have all of its turrets fire at once at the hostile ships in its cone',
		tone: '#ff6a2e'
	},
	drones: {
		name: 'Drones',
		about:
			'Click a hostile ship to attack it, empty space to guard it, or your own ship to launch them, call them close or dock them',
		tone: '#4f9dff'
	},
	escorts: {
		name: 'Escorts',
		about: 'Click a hostile ship to attack it, or empty space to guard it',
		tone: '#2fc7b0'
	}
};
