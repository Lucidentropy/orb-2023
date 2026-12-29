import { getContext, onDestroy, setContext } from 'svelte';
import type { NumberControl } from '$lib/data/orbitalVelocity/tuning';
import type { LinearColor } from '$lib/types/orbitalVelocity';

/** Picks new values, either for one control on its own or for a whole group that has to go together. */
export interface Throw {
	number: (control: NumberControl, now: number, start?: number) => number;
	color: (start: LinearColor) => LinearColor;
}

export type Roll = (thrown: Throw) => void;

export interface Dice {
	one: (roll: Roll) => void;
	group: (roll: (thrown: Throw) => Promise<void>) => void;
}

const DICE = Symbol('dice');
const GROUP = Symbol('dice group');

/** Gives every control and group inside this component a Randomize button. */
export const setDice = (dice: Dice) => setContext(DICE, dice);

/** Has the group that a control is in randomize it too. Without `setDice` there's nothing to press. */
export function joinDice(roll: Roll): Dice | undefined {
	const dice = getContext<Dice | undefined>(DICE);
	const group = getContext<Set<Roll> | undefined>(GROUP);
	if (dice && group) {
		group.add(roll);
		onDestroy(() => group.delete(roll));
	}
	return dice;
}

export const startGroup = () => setContext(GROUP, new Set<Roll>());
