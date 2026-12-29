import type { PilotSave } from '$lib/types/orbitalVelocity';
import { ENTRANCES, isDissonant } from './dissonant';
import { isObject } from './lookTuning';
import { withEvent } from './storyEvents';

/** What a pilot who has never been in dissonant space knows about it. */
export const NOTHING_FOUND: PilotSave['dissonant'] = { found: [], told: false };

export function readDissonant(value: unknown): PilotSave['dissonant'] {
	if (!isObject(value)) return NOTHING_FOUND;
	const found = Array.isArray(value.found) ? value.found : [];
	return {
		found: ENTRANCES.flatMap(({ inside }) => (found.includes(inside) ? [inside] : [])),
		told: value.told === true
	};
}

/** A pilot's save once they're in a system: only the ways into dissonant space are remembered. */
export function withDissonance(save: PilotSave, system: string): PilotSave {
	if (!isDissonant(system)) return save;
	const { found, told } = save.dissonant;
	const isNew = ENTRANCES.some(({ inside }) => inside === system) && !found.includes(system);
	if (told && !isNew) return save;
	const after = { ...save, dissonant: { found: isNew ? [...found, system] : found, told: true } };
	return told ? after : withEvent(after, 'dissonant-space');
}
