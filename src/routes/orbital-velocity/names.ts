import { eliteOf } from '$lib/data/orbitalVelocity/elites';
import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
import type { HudPalette } from './hud';

/** Those whose names have a color of their own, and what to call them. */
export const KNOWN = { captain: 'Captain', elite: 'Elite captain', player: 'Player' };
export type Known = keyof typeof KNOWN;

export const NAME_TOKENS: Record<Known, string> = {
	captain: 'var(--game-captain)',
	elite: 'var(--game-elite)',
	player: 'var(--game-radar-player)'
};

/** The same for what's drawn on a canvas. */
export const nameColor = (palette: HudPalette, known: Known | undefined) =>
	known && { captain: palette.captain, elite: palette.elite, player: palette.radarPlayer }[known];

/** What a trader's pilot is, or undefined for anyone who isn't a special captain. */
export function knownPilot(pilot: string | undefined): Known | undefined {
	if (eliteOf(pilot)) return 'elite';
	return SPECIAL_PILOTS.some(({ id }) => id === pilot) ? 'captain' : undefined;
}

/** Where a name is in a text: its first character, and the one after its last. */
export interface Mention {
	from: number;
	to: number;
	known: Known;
}

const inWord = (character: string | undefined) => !!character && /[\p{L}\p{N}]/u.test(character);

/** Finds the names of special captains and of these players in a text, in the order they're in it. */
export function mentionsIn(
	text: string,
	players: { name: string }[],
	around: (string | undefined)[]
): Mention[] {
	const names = [
		...SPECIAL_PILOTS.filter(({ id, everydayName }) => !everydayName || around.includes(id)).map(
			({ id, name }) => ({ name, known: knownPilot(id)! })
		),
		...players.map(({ name }) => ({ name, known: 'player' as const }))
	].toSorted((a, b) => b.name.length - a.name.length);
	const found: Mention[] = [];
	for (const { name, known } of names) {
		if (!name) continue;
		for (let from = text.indexOf(name); from >= 0; from = text.indexOf(name, from + 1)) {
			const to = from + name.length;
			if (inWord(text[from - 1]) || inWord(text[to])) continue;
			if (found.some((one) => from < one.to && one.from < to)) continue;
			found.push({ from, to, known });
		}
	}
	return found.toSorted((a, b) => a.from - b.from);
}
