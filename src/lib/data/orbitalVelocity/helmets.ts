import type {
	FactionId,
	HelmetColor,
	HelmetId,
	HelmetType,
	PilotHelmet
} from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { FACTIONS } from './factions';
import { isObject } from './lookTuning';

/** Nobody in the game has a face. This is what a pilot is known by instead. */
export const HELMETS: Record<HelmetId, HelmetType> = {
	standard: {
		name: 'Standard Issue',
		about: 'Comes free with the ship. Nearly everyone’s first helmet, and plenty of people’s last.'
	},
	fishbowl: {
		name: 'Fishbowl',
		about: 'All visor. A great view in every direction, and nowhere to hide a sandwich.'
	},
	welder: {
		name: 'Faceplate',
		about: 'Flat plates and a narrow slit, from a shipyard that had a lot of hull left over.'
	},
	bucket: {
		name: 'Bucket',
		about: 'Riveted, flat on top, and loud when it rains, which in space is never.'
	},
	wasp: {
		name: 'Wasp',
		about: 'Two big lenses and a pair of antennas. One of them gets the radio.'
	},
	diver: {
		name: 'Deep Diver',
		about: 'Built for the bottom of an ocean. It holds air in, so it works up here too.'
	},
	rally: {
		name: 'Rally',
		about: 'A peak against the sun and a chin that arrives before you do.'
	},
	parade: {
		name: 'Parade Crest',
		about: 'The brush has no use at all, and has to be combed.'
	},
	test: {
		name: 'Test Card',
		about: 'An old television with someone in it. Reception is best near a star.'
	},
	heron: {
		name: 'Heron',
		about: 'The beak is full of filters. Nobody asks what the last one was for.'
	}
};

export const HELMET_IDS = Object.keys(HELMETS) as HelmetId[];

export const HELMET_COLORS: Record<HelmetColor, string> = {
	shell: 'Helmet',
	trim: 'Trim',
	visor: 'Visor and lights',
	suit: 'Suit'
};

const COLOR_IDS = Object.keys(HELMET_COLORS) as HelmetColor[];

/** Colors that go together: helmet, trim, visor and suit. */
const SCHEMES: [shell: string, trim: string, visor: string, suit: string][] = [
	['#e8e6df', '#d9622b', '#f0a63c', '#4b5866'],
	['#2f5f9e', '#e9e4d4', '#ffb648', '#27303d'],
	['#b3312c', '#ece7da', '#5fc4e8', '#3a3d45'],
	['#e3b23c', '#2b2d33', '#59d0c4', '#54483a'],
	['#3f7d5c', '#e6d9b0', '#f2c14e', '#38433d'],
	['#26282e', '#c9a14a', '#e0483e', '#3b3e47'],
	['#8f98a3', '#3d6fb4', '#7fd4ff', '#2f3a4c'],
	['#6b4a8c', '#e7c65a', '#ff8fc7', '#322b40'],
	['#d98a9e', '#f4efe6', '#8fe3ff', '#5b4a5c'],
	['#c07a3e', '#5b3a29', '#9be0a8', '#6a5a45'],
	['#e4ded0', '#2f7f86', '#ff9a5a', '#2e5358'],
	['#5a6b3c', '#d8cfa8', '#f0803c', '#474a35'],
	['#f1f3f5', '#23262c', '#4aa3ff', '#d5dadf'],
	['#17324d', '#ff7a45', '#7df0d0', '#b9c2c9']
];

/** Any helmet, in colors that go together. */
export function randomHelmet(random: Random = Math.random): PilotHelmet {
	const id = HELMET_IDS[Math.floor(random() * HELMET_IDS.length)];
	const [shell, trim, visor, suit] = SCHEMES[Math.floor(random() * SCHEMES.length)];
	return { id, colors: { shell, trim, visor, suit } };
}

/** The helmet a pilot wears, which goes by their name until they've picked one. */
export const helmetOf = (picked: PilotHelmet | null | undefined, name: string): PilotHelmet =>
	picked ?? randomHelmet(seededRandom(hashText(`helmet:${name}`)));

/** What a faction's own pilots wear with its color: helmet and suit. */
const UNIFORMS: [shell: string, suit: string][] = [
	['#e4e1d8', '#3d434c'],
	['#8d939b', '#2c3038'],
	['#3a3d44', '#565c66']
];

/**
 * The helmet of someone nobody is playing, always the same for the same `seed`. Those who fly for a
 * faction have its color on it.
 */
export function crewHelmet(seed: string, faction?: FactionId | null): PilotHelmet {
	const random = seededRandom(hashText(`crew:${seed}`));
	const helmet = randomHelmet(random);
	if (!faction) return helmet;
	const [shell, suit] = UNIFORMS[Math.floor(random() * UNIFORMS.length)];
	const trim = toHex(FACTIONS[faction].color);
	return { ...helmet, colors: { ...helmet.colors, shell, trim, suit } };
}

/** Reads a helmet that was saved or sent, or null if there's anything wrong with it. */
export function readHelmet(value: unknown): PilotHelmet | null {
	if (!isObject(value) || !isObject(value.colors)) return null;
	const { id, colors } = value;
	const known = HELMET_IDS.find((helmet) => helmet === id);
	const read = COLOR_IDS.map((part) => colors[part]);
	if (!known || !read.every((color) => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color)))
		return null;
	const [shell, trim, visor, suit] = read as string[];
	return { id: known, colors: { shell, trim, visor, suit } };
}
