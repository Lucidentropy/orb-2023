export interface WowDifficultySlot {
	label: string;
	name: string;
	/** Blizzard difficulty types that count toward this slot. */
	types: string[];
}

// Wrath through Mists raids had separate 10 and 25-player lockouts, so each size gets its own slot.
const SLOTS: WowDifficultySlot[] = [
	{ label: 'R', name: 'Raid Finder', types: ['LFR'] },
	{ label: '10', name: '10 Player', types: ['LEGACY_10_MAN'] },
	{ label: '25', name: '25 Player', types: ['LEGACY_25_MAN'] },
	{ label: '10H', name: '10 Player Heroic', types: ['LEGACY_10_MAN_HEROIC'] },
	{ label: '25H', name: '25 Player Heroic', types: ['LEGACY_25_MAN_HEROIC'] },
	{ label: 'N', name: 'Normal', types: ['NORMAL'] },
	{ label: 'H', name: 'Heroic', types: ['HEROIC'] },
	{ label: 'M', name: 'Mythic', types: ['MYTHIC'] }
];

/** Stands in for Normal on raids that now only run at that difficulty through Timewalking. */
export const TIMEWALKING: WowDifficultySlot = {
	label: 'TW',
	name: 'Timewalking',
	types: ['NORMAL']
};

/** The difficulty slots that apply to a set of Blizzard difficulty types, easiest first. */
export function difficultySlots(modes: string[]): WowDifficultySlot[] {
	return SLOTS.filter((slot) => slot.types.some((t) => modes.includes(t)));
}
