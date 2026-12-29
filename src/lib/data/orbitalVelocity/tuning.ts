const DEGREES = 180 / Math.PI;

/** A number that can be tuned in the game. The limits and step are in the units it's shown in. */
export interface NumberControl {
	label: string;
	min: number;
	max: number;
	step: number;
	/** Stored in radians and shown in degrees. */
	degrees?: boolean;
	/** What each value is called, from 0 up, for a choice rather than an amount. */
	names?: string[];
	usual?: number[];
	/** Added after planets were first made from seeds. Randomize leaves it alone, so those planets stay as they were. */
	later?: true;
}

export function toShown({ step, degrees }: NumberControl, stored: number): number {
	const decimals = String(step).split('.')[1]?.length ?? 0;
	return Number((stored * (degrees ? DEGREES : 1)).toFixed(decimals));
}

export function toStored({ min, max, degrees }: NumberControl, shown: number): number {
	const value = Math.min(max, Math.max(min, shown));
	return degrees ? Number((value / DEGREES).toFixed(5)) : value;
}

export function isAllowed(control: NumberControl, stored: unknown): stored is number {
	if (typeof stored !== 'number' || !Number.isFinite(stored)) return false;
	const shown = toShown(control, stored);
	return shown >= control.min && shown <= control.max;
}
