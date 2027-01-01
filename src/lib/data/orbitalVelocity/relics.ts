import type { RelicId, SystemObject } from '$lib/types/orbitalVelocity';

export const RELIC_NOTICED = 900;

export interface Relic {
	name: string;
	kind: string;
	detail: string;
	says: string;
	asks: { label: string; answer: string }[];
}

export const RELICS: Record<RelicId, Relic> = {
	'voyager-1': {
		name: 'Voyager 1',
		kind: 'Probe',
		detail: 'Probe · Earth · Launched 1977',
		says: 'Hello from the children of planet Earth.',
		asks: [
			{
				label: 'What is this?',
				answer:
					'One of two probes that NASA launched in 1977. This one left on September 5, flew past Jupiter and Saturn, and in 2012 became the first thing people made to reach interstellar space. The voice is from a gold-plated record on its side, with greetings in 55 languages.'
			},
			{
				label: 'Look up its last photos',
				answer:
					'In February 1990 it turned its camera around for one last set of pictures. Earth is in one of them, smaller than a pixel. They called it the Pale Blue Dot.'
			},
			{
				label: 'How did it get here?',
				answer:
					'It was going to pass a star called Gliese 445 in about 40,000 years. It’s early, and nobody has worked out why.'
			}
		]
	},
	'voyager-2': {
		name: 'Voyager 2',
		kind: 'Probe',
		detail: 'Probe · Earth · Launched 1977',
		says: 'Friends from space, how are you all? Have you eaten yet? Come visit us if you have time.',
		asks: [
			{
				label: 'What is this?',
				answer:
					'The other Voyager. It left on August 20, 1977, two weeks before Voyager 1, and flew past Jupiter, Saturn, Uranus and Neptune. Nothing had been to the last two before. The greeting is in Amoy, one of 55 languages on the gold-plated record it carries.'
			},
			{
				label: 'Check its computers',
				answer:
					'There are six, with about 68 KB of memory between them. Your ship’s coffee machine has more.'
			},
			{
				label: 'How did it get here?',
				answer:
					'It was going to pass a star called Ross 248 in about 40,000 years. Either it found a shortcut or someone gave it a lift.'
			}
		]
	},
	'voyager-3': {
		name: 'Voyager 3',
		kind: 'Probe',
		detail: 'Probe · Earth · No launch on record',
		says: 'Hello again from the children of planet Earth.',
		asks: [
			{
				label: 'What is this?',
				answer:
					'NASA launched two Voyagers. The plate on this one says 3, and the rivets match. There’s no record of anyone building it, launching it or missing it.'
			},
			{
				label: 'Play the rest of the record',
				answer:
					'The other two have greetings in 55 languages. This one has 56. You don’t know the last one, but you’re fairly sure your name is in it.'
			},
			{
				label: 'Look at the patches',
				answer:
					'Someone has been out here to fix the dish, more than once. They left a light on so they could find it again.'
			}
		]
	},
	orbiter: {
		name: 'Resolute',
		kind: 'Space shuttle',
		detail: 'Space shuttle · OV-106 · Nobody aboard',
		says: 'You’ve reached the space shuttle Resolute. We can’t come to the radio right now.',
		asks: [
			{
				label: 'What is this?',
				answer:
					'NASA’s space shuttles flew 135 missions between 1981 and 2011. They took off like a rocket and landed like a glider. Five of them went to space, never more than a few hundred kilometers up, and this isn’t one of the five.'
			},
			{
				label: 'Look through the windows',
				answer:
					'Seven seats, seven suits hung up neatly, and a checklist floating by the hatch. Everything on it is ticked, down to “Lights off”.'
			},
			{
				label: 'Look up the name',
				answer:
					'HMS Resolute was a British ship that was left behind in the Arctic ice in 1854. An American whaler found it the next year, 1,200 miles away, with nobody aboard. A desk in the White House was made out of its timbers.'
			}
		]
	}
};

const isRelicId = (id: string): id is RelicId => Object.hasOwn(RELICS, id);

export const relicOf = (object: SystemObject | null | undefined): Relic | null =>
	object?.kind === 'station' && isRelicId(object.stationClass) ? RELICS[object.stationClass] : null;

export const isBeacon = (object: SystemObject | null | undefined): boolean =>
	object?.kind === 'station' && object.stationClass === 'beacon';

/** What answers when a place with nobody on the radio is hailed: a relic, or a recording. */
export function recordingOf(
	object: SystemObject | null | undefined
): Pick<Relic, 'detail' | 'says' | 'asks'> | null {
	const relic = relicOf(object);
	if (relic || object?.kind !== 'station') return relic;
	if (!isBeacon(object) && !object.recording) return null;
	const kind = isBeacon(object) ? 'Map beacon' : 'Station';
	const by = object.placedBy ? ` · Put up by ${object.placedBy}` : '';
	return { detail: `${kind}${by} · Recording`, says: object.description, asks: [] };
}

export const isNoticed = (object: SystemObject, from: { x: number; y: number }): boolean =>
	!relicOf(object) || Math.hypot(object.x - from.x, object.y - from.y) < RELIC_NOTICED;
