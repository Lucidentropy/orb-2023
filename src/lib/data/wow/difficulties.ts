export interface WowDifficultySlot {
	label: string;
	name: string;
	/** Blizzard difficulty types that count toward this slot. */
	types: string[];
}

// Legacy 10/25-player modes count toward Normal and Heroic.
const SLOTS: WowDifficultySlot[] = [
	{ label: 'R', name: 'Raid Finder', types: ['LFR'] },
	{ label: 'N', name: 'Normal', types: ['NORMAL', 'LEGACY_10_MAN', 'LEGACY_25_MAN'] },
	{ label: 'H', name: 'Heroic', types: ['HEROIC', 'LEGACY_10_MAN_HEROIC', 'LEGACY_25_MAN_HEROIC'] },
	{ label: 'M', name: 'Mythic', types: ['MYTHIC'] }
];

/** The difficulty slots that apply to a set of Blizzard difficulty types, easiest first. */
export function difficultySlots(modes: string[]): WowDifficultySlot[] {
	return SLOTS.filter((slot) => slot.types.some((t) => modes.includes(t)));
}
