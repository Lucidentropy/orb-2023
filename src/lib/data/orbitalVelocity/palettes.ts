import type { Random } from '$lib/orbitalVelocity/random';
import type {
	Faction,
	LinearColor,
	Palette,
	PaletteColor,
	PaletteSlot,
	ShipColors
} from '$lib/types/orbitalVelocity';
import { isColor, isObject } from './lookTuning';

/** What each slot paints, in the order they're shown. Markings are what takes a faction's color. */
export const PALETTE_SLOTS: Record<PaletteSlot, string> = {
	hull: 'Primary',
	plating: 'Secondary',
	trim: 'Trim',
	marking: 'Markings',
	crates: 'Cargo',
	otherCrates: 'Cargo 2'
};

export const SLOT_IDS = Object.keys(PALETTE_SLOTS) as PaletteSlot[];
export const MOST_LIVERIES = 10;
const MOST_WEIGHT = 10;

/** One of a faction's liveries, more likely the heavier it is. */
export function pickLivery(liveries: Palette[], random: Random): Palette | null {
	let left = random() * liveries.reduce((sum, { weight }) => sum + weight, 0);
	return liveries.find(({ weight }) => (left -= weight) < 0) ?? liveries.at(-1) ?? null;
}

const colorOf = (color: PaletteColor, faction: Faction): LinearColor =>
	color === 'faction' ? faction.color : color;

/** A ship's colors in a livery, and the color of its markings if the livery sets them. */
export function paintedWith(
	colors: ShipColors,
	livery: Palette,
	faction: Faction
): { colors: ShipColors; marking: LinearColor | null } {
	const painted = { ...colors };
	let marking: LinearColor | null = null;
	for (const slot of SLOT_IDS) {
		const color = livery.colors[slot];
		if (!color) continue;
		if (slot === 'marking') marking = colorOf(color, faction);
		else painted[slot] = colorOf(color, faction);
	}
	return { colors: painted, marking };
}

/** Reads a faction's liveries from a request, or null if any of it isn't allowed. */
export function readLiveries(value: unknown): Palette[] | null {
	if (!Array.isArray(value) || value.length > MOST_LIVERIES) return null;
	const liveries: Palette[] = [];
	for (const given of value) {
		if (!isObject(given) || !isObject(given.colors)) return null;
		const { weight } = given;
		if (typeof weight !== 'number' || !(weight > 0) || weight > MOST_WEIGHT) return null;
		const colors: Palette['colors'] = {};
		for (const [slot, color] of Object.entries(given.colors)) {
			if (!SLOT_IDS.includes(slot as PaletteSlot)) return null;
			if (color !== 'faction' && !isColor(color)) return null;
			colors[slot as PaletteSlot] = color as PaletteColor;
		}
		liveries.push({ weight, colors });
	}
	return liveries;
}
