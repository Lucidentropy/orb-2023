import type {
	IssueArea,
	IssueHappens,
	IssueKind,
	IssueReport,
	IssueSeverity
} from '$lib/types/orbitalVelocity';

interface Choice<T extends string> {
	id: T;
	label: string;
}

export const ISSUE_KINDS: Choice<IssueKind>[] = [
	{ id: 'bug', label: 'Bug' },
	{ id: 'looks', label: 'Looks wrong' },
	{ id: 'slow', label: 'Slow or stutters' },
	{ id: 'balance', label: 'Balance' },
	{ id: 'idea', label: 'Idea' },
	{ id: 'other', label: 'Other' }
];

export const ISSUE_AREAS: Choice<IssueArea>[] = [
	{ id: 'flight', label: 'Flying' },
	{ id: 'combat', label: 'Weapons and combat' },
	{ id: 'ships', label: 'Ships and models' },
	{ id: 'npcs', label: 'Other ships and traffic' },
	{ id: 'landing', label: 'Landing and ports' },
	{ id: 'jumping', label: 'Map and jumping' },
	{ id: 'space', label: 'Planets, stations and sky' },
	{ id: 'interface', label: 'Menus and HUD' },
	{ id: 'other', label: 'Something else' }
];

export const ISSUE_SEVERITIES: Choice<IssueSeverity>[] = [
	{ id: 'minor', label: 'Minor' },
	{ id: 'annoying', label: 'Annoying' },
	{ id: 'blocking', label: "Can't go on" },
	{ id: 'crash', label: 'Crashed or froze' }
];

export const ISSUE_HAPPENS: Choice<IssueHappens>[] = [
	{ id: 'once', label: 'Once' },
	{ id: 'sometimes', label: 'Sometimes' },
	{ id: 'always', label: 'Every time' }
];

export const ISSUE_STATUSES = ['open', 'fixed', 'wontfix', 'duplicate'] as const;

export const SUMMARY_LENGTH = 140;
export const DETAILS_LENGTH = 3000;
/** The most a report's game details can take up, as JSON. */
const CONTEXT_BYTES = 6000;

const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);
const oneOf = <T extends string>(list: readonly { id: T }[], value: unknown): T | null =>
	ids(list).includes(value as string) ? (value as T) : null;

/** A report as a browser sent it, or null if anything in it isn't allowed. */
export function readIssueReport(value: Record<string, unknown>): IssueReport | null {
	const kind = oneOf(ISSUE_KINDS, value.kind);
	const severity = oneOf(ISSUE_SEVERITIES, value.severity);
	const happens = oneOf(ISSUE_HAPPENS, value.happens);
	const areas = Array.isArray(value.areas)
		? [...new Set(value.areas.map((area) => oneOf(ISSUE_AREAS, area)))]
		: null;
	const summary = typeof value.summary === 'string' ? value.summary.trim() : '';
	const details = typeof value.details === 'string' ? value.details.trim() : '';
	const context =
		value.context && typeof value.context === 'object' && !Array.isArray(value.context)
			? (value.context as Record<string, unknown>)
			: {};
	if (!kind || !severity || !happens || !areas || areas.includes(null)) return null;
	if (!summary || summary.length > SUMMARY_LENGTH || details.length > DETAILS_LENGTH) return null;
	if (JSON.stringify(context).length > CONTEXT_BYTES) return null;
	return {
		kind,
		severity,
		happens,
		areas: areas.filter((area) => area !== null),
		summary,
		details,
		context
	};
}
