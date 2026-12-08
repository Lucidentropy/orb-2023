export const fmt = (n: number) => n.toLocaleString('en-US');

export const percent = (n: number | null, digits = 0) =>
	n === null ? '–' : `${(n * 100).toFixed(digits)}%`;

export const plural = (n: number, word: string) => `${fmt(n)} ${n === 1 ? word : word + 's'}`;

/** Bar width as a share of the largest value, never fully empty. */
export const barWidth = (n: number, of: number) => `${Math.max(1, Math.round((n / Math.max(1, of)) * 100))}%`;

/** Relative change from previous to current, or null when there is nothing to compare with. */
export function change(current: number | null, previous: number | null): number | null {
	if (current === null || previous === null || previous === 0) return null;
	return (current - previous) / previous;
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
	weekday: 'short',
	day: 'numeric',
	month: 'short',
	timeZone: 'UTC'
});
const shortDayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "2026-12-02" as "Wed 2 Dec", or "2 Dec" when short. */
export function dayLabel(key: string, short = false): string {
	const date = new Date(`${key}T00:00:00Z`);
	if (Number.isNaN(date.getTime())) return key;
	return (short ? shortDayFormat : dayFormat).format(date);
}

const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "2026-12" as "Dec 2026". */
export function monthLabel(key: string): string {
	const date = new Date(`${key}-01T00:00:00Z`);
	return Number.isNaN(date.getTime()) ? key : monthFormat.format(date);
}

export function timeAgo(iso: string, now: number): string {
	const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
	if (seconds < 60) return `${seconds}s ago`;
	if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
	if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
	return `${Math.floor(seconds / 86400)}d ago`;
}

/** The highlight color at a given strength, for heatmap cells and chart segments. */
export const shade = (strength: number) =>
	`color-mix(in srgb, var(--orb-highlight) ${Math.round(strength)}%, transparent)`;
