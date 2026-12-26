import { SEED } from '$lib/data/orbitalVelocity/lookTuning';
import { MENU_SEEDS } from '$lib/data/orbitalVelocity/menuSeeds';
import { PHENOMENA } from '$lib/data/orbitalVelocity/phenomena';
import type { PhenomenonId } from '$lib/types/orbitalVelocity';

export interface CreationSeed {
	phenomenon: PhenomenonId | null;
	seed: number;
	changes: string;
	packed: boolean;
}

export const LONGEST_SEED = 1200;

const PARTS = /^(?:([a-z-]+)-)?(\d{1,6})(?:([.~])([\w-]+))?$/;

export function readCreationSeed(text: string): CreationSeed | null {
	if (text.length > LONGEST_SEED) return null;
	const [, id, digits, mark, changes = ''] = PARTS.exec(text) ?? [];
	if (!digits) return null;
	const seed = Number(digits);
	const packed = mark === '~';
	if (!id) return seed < MENU_SEEDS ? { phenomenon: null, seed, changes, packed } : null;
	if (!Object.hasOwn(PHENOMENA, id) || seed < SEED.min || seed > SEED.max) return null;
	return { phenomenon: id as PhenomenonId, seed, changes, packed };
}

export type SystemSeed = Omit<CreationSeed, 'phenomenon'>;

export function readSystemSeed(text: string): SystemSeed | null {
	const wanted = readCreationSeed(text);
	return wanted && !wanted.phenomenon ? wanted : null;
}
