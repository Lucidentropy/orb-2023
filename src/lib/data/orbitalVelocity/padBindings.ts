import type { PadBindings, PadChoice } from '$lib/types/orbitalVelocity';

/** The buttons that can trade places in flight. The sticks and the D-pad also move through windows, so they stay. */
export const PAD_CHOICES: PadChoice[] = [
	...(['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt'] as const),
	...(['view', 'menu', 'l3', 'r3'] as const)
];

export const isPadChoice = (button: unknown): button is PadChoice =>
	PAD_CHOICES.includes(button as PadChoice);

/** The button to press for what another one does to begin with. */
export const buttonFor = <Button extends string>(
	changes: PadBindings,
	button: Button
): Button | PadChoice => (isPadChoice(button) && changes[button]) || button;

/** Has a button do what another one does to begin with. Whatever that was on goes to the button's old job. */
export function withButton(
	changes: PadBindings,
	job: PadChoice,
	button: PadChoice
): { changes: PadBindings; swapped: PadChoice | null } {
	const other = PAD_CHOICES.find((one) => one !== job && buttonFor(changes, one) === button);
	const next = { ...changes, [job]: button };
	if (other) next[other] = buttonFor(changes, job);
	const moved = PAD_CHOICES.filter((one) => buttonFor(next, one) !== one);
	return {
		changes: Object.fromEntries(moved.map((one) => [one, next[one]])),
		swapped: other ?? null
	};
}

/** Reads saved buttons. They only count if every button still does one thing. */
export function readPadBindings(value: unknown): PadBindings {
	const given = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const moved = PAD_CHOICES.filter((job) => isPadChoice(given[job]) && given[job] !== job);
	const changes: PadBindings = Object.fromEntries(moved.map((job) => [job, given[job]]));
	const buttons = new Set(PAD_CHOICES.map((job) => buttonFor(changes, job)));
	return buttons.size === PAD_CHOICES.length ? changes : {};
}
