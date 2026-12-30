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
	/** Says more about it when it's pointed at. */
	title?: string;
}

export const ISSUE_KINDS: Choice<IssueKind>[] = [
	{ id: 'bug', label: 'Bug' },
	{ id: 'looks', label: 'Looks wrong' },
	{ id: 'slow', label: 'Slow or stutters' },
	{ id: 'balance', label: 'Balance' },
	{ id: 'idea', label: 'Idea' },
	{ id: 'other', label: 'Other' }
];

/** What each kind of report is asked for, with examples. */
export const ISSUE_PROMPTS: Record<IssueKind, { title: string; example: string; details: string }> =
	{
		bug: {
			title: 'What happened',
			example: 'The shuttle landed inside the station',
			details: 'What you were doing, what you expected, how to make it happen again'
		},
		looks: {
			title: 'What looks wrong',
			example: 'The station’s shadow is on the wrong side',
			details: 'Where you saw it, and what it looks like'
		},
		slow: {
			title: 'When is it slow',
			example: 'It stutters when I land on a planet',
			details: 'What was on the screen, how long it lasted, whether it happens each time'
		},
		balance: {
			title: 'What’s too much or too little',
			example: 'Torpedoes take too long to reload',
			details: 'What you were flying, and what would feel better'
		},
		idea: {
			title: 'What’s the idea',
			example: 'Let me name my ship',
			details: 'How it would work, and what it would be good for'
		},
		other: {
			title: 'What’s it about',
			example: 'One line that sums it up',
			details: 'Anything else that helps to understand it'
		}
	};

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
	{
		id: 'blocking',
		label: 'Soft lock',
		title: 'The game still runs, but you’re stuck and can’t go on'
	},
	{ id: 'crash', label: 'Crashed or froze' }
];

export const ISSUE_HAPPENS: Choice<IssueHappens>[] = [
	{ id: 'once', label: 'Once' },
	{ id: 'sometimes', label: 'Sometimes' },
	{ id: 'always', label: 'Every time' },
	{ id: 'na', label: 'N/A' }
];

export const ISSUE_STATUSES = ['open', 'fixed', 'wontfix', 'duplicate'] as const;

export const SUMMARY_LENGTH = 140;
export const DETAILS_LENGTH = 3000;
/** The most a report's game details can take up, as JSON. */
const CONTEXT_BYTES = 20_000;
/** What's left out of them when they're over that, as the rest is still worth having. */
const LONG_DETAILS = ['escorts', 'hostiles'];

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
	let context =
		value.context && typeof value.context === 'object' && !Array.isArray(value.context)
			? (value.context as Record<string, unknown>)
			: {};
	const tooLong = () => JSON.stringify(context).length > CONTEXT_BYTES;
	if (tooLong())
		context = Object.fromEntries(
			Object.entries(context).filter(([key]) => !LONG_DETAILS.includes(key))
		);
	if (!kind || !severity || !happens || !areas || areas.includes(null)) return null;
	if (!summary || summary.length > SUMMARY_LENGTH || details.length > DETAILS_LENGTH) return null;
	if (tooLong()) return null;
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
