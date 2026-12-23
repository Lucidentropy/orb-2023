/** The year every pilot starts in, like the StartYear of EV's `chär`. */
export const START_YEAR = 2371;

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

/** A day of a pilot's career as a date. A year here is twelve months of thirty days. */
export function dateOf(day: number): string {
	const since = Math.max(0, Math.floor(day) - 1);
	const month = MONTHS[Math.floor(since / 30) % 12];
	return `${(since % 30) + 1} ${month} ${START_YEAR + Math.floor(since / 360)}`;
}
