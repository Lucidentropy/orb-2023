import type {
	Mission,
	MissionMoment,
	PendingEvent,
	PilotSave,
	StoryEvent,
	StoryEventId
} from '$lib/types/orbitalVelocity';
import { formatCredits } from './goods';
import { isObject } from './lookTuning';
import { cargoText } from './missions';

const LOAN = 500;

/** Every event that can come up. Those starting with `sample` are only for the Sandbox. */
export const STORY_EVENTS: Record<StoryEventId, StoryEvent> = {
	'sample-notice': {
		title: 'The cargo has spoiled',
		kicker: 'Sample event',
		text: [
			'The crates started to smell two systems ago. Now they’ve started to leak.',
			'Nobody is going to sign for them.'
		],
		choices: [{ label: 'OK' }]
	},
	'sample-choice': {
		title: 'Someone sits down across from you',
		kicker: 'Sample event',
		helmet: {
			id: 'corsair',
			colors: { shell: '#2f4a4a', trim: '#d9a441', visor: '#7fd6c2', suit: '#4a3340' }
		},
		text: [
			'“I’ve been watching you play. I fix engines, I’m good at it, and I owe someone in this bar more than I have on me.”'
		],
		choices: [
			{
				label: 'Pay what they owe',
				note: formatCredits(LOAN),
				does: (save) =>
					save.credits < LOAN
						? `You only have ${formatCredits(save.credits)}`
						: withEvent({ ...save, credits: save.credits - LOAN }, 'sample-thanks')
			},
			{ label: 'Ask who they owe', does: (save) => withEvent(save, 'sample-notice') },
			{ label: 'Go back to your game', note: 'They’ll find someone else' }
		]
	},
	'sample-thanks': {
		title: 'Paid in full',
		kicker: 'Sample event',
		text: ['They count it twice, nod, and go to settle up.'],
		choices: [{ label: 'OK' }]
	}
};

export const isStoryEvent = (value: unknown): value is StoryEventId =>
	typeof value === 'string' && Object.hasOwn(STORY_EVENTS, value);

/** A pilot's save with an event waiting for them, unless it already is. `words` fill the gaps in its text. */
export const withEvent = (
	save: PilotSave,
	id: StoryEventId,
	words?: Record<string, string>
): PilotSave =>
	save.events.some((waiting) => waiting.id === id)
		? save
		: { ...save, events: [...save.events, { id, ...(words ? { words } : {}) }] };

/** The same with the events that missions have for something that has just happened to them. */
export const withMissionEvents = (
	save: PilotSave,
	missions: Mission[],
	moment: MissionMoment
): PilotSave =>
	missions.reduce((after, { events, title, cargo }) => {
		const id = events?.[moment];
		return id
			? withEvent(after, id, { mission: title, cargo: cargo ? cargoText(cargo) : '' })
			: after;
	}, save);

/** A pilot's save once they've picked a choice, why they can't, or null if they weren't being asked that. */
export function answered(save: PilotSave, id: unknown, choice: unknown): PilotSave | string | null {
	const [asked, ...events] = save.events;
	if (!asked || asked.id !== id || typeof choice !== 'number') return null;
	const picked = STORY_EVENTS[asked.id].choices[choice];
	if (!picked) return null;
	const after = { ...save, events };
	return picked.does?.(after) ?? after;
}

export const readEvents = (value: unknown): PendingEvent[] =>
	Array.isArray(value)
		? value.flatMap((one) => {
				if (!isObject(one) || !isStoryEvent(one.id)) return [];
				if (!isObject(one.words)) return [{ id: one.id }];
				const words = Object.entries(one.words).filter(
					(word): word is [string, string] => typeof word[1] === 'string'
				);
				return [{ id: one.id, words: Object.fromEntries(words) }];
			})
		: [];

const MOMENTS: MissionMoment[] = ['taken', 'arrived', 'late', 'done', 'failed'];

export function readMissionEvents(value: unknown): Mission['events'] {
	if (!isObject(value)) return undefined;
	const events = MOMENTS.flatMap((moment) => {
		const id = value[moment];
		return isStoryEvent(id) ? [[moment, id] as const] : [];
	});
	return events.length ? Object.fromEntries(events) : undefined;
}
