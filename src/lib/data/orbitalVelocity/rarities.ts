export type RarityId = 'common' | 'rare' | 'mythical' | 'time-lost' | 'never';

/** How often a named pilot turns up when a system's traffic calls for one. */
export interface Rarity {
	name: string;
	/** The chance they come when they're the one picked; otherwise an ordinary ship does. */
	chance: number;
	description: string;
}

/** In order, from the most often seen. */
export const RARITIES: Record<RarityId, Rarity> = {
	common: { name: 'Common', chance: 1, description: 'Turns up like any other named pilot.' },
	rare: {
		name: 'Rare',
		chance: 0.25,
		description: 'Most players will have seen them, but nobody could find them on purpose.'
	},
	mythical: {
		name: 'Mythical',
		chance: 0.04,
		description: 'Quite rare. Anyone who has played for a long time should have seen them once.'
	},
	'time-lost': {
		name: 'Time-Lost',
		chance: 0.004,
		description: 'So rare that most will never see them, and the lucky ones only once.'
	},
	never: { name: 'Never', chance: 0, description: 'Never picked to turn up.' }
};

export const RARITY_IDS = Object.keys(RARITIES) as RarityId[];

export const isRarity = (id: unknown): id is RarityId =>
	typeof id === 'string' && Object.hasOwn(RARITIES, id);
