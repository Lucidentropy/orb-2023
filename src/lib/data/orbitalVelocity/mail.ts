import type { Letter, LetterId, PilotSave, ReceivedLetter } from '$lib/types/orbitalVelocity';
import { formatCredits } from './goods';
import { isObject } from './lookTuning';

const INES = { from: 'Ines Okoro', role: 'Postmaster, Mail Corps' };
const WILMA = { from: 'Wilma Tack', role: 'Dockmaster, Orb Station' };

/**
 * Every letter a pilot can get, each only once. One with `when` is sent as soon as that's true of
 * the pilot, and any other by the mission that has it as its `letter`.
 */
export const LETTERS: Record<LetterId, Letter> = {
	welcome: {
		...INES,
		subject: 'Your mailbox',
		text: [
			'You have a mailbox now. Every pilot gets one, including the ones who tell us they don’t want one.',
			'Ask for your mail at any Port authority that takes it and they’ll have yours, whichever one it was sent to. Please don’t ask how. The answer is forms.',
			'We don’t deliver to ships. We tried it once and the carrier is still out there.'
		],
		when: ({ introduced }) => introduced
	},
	alpha: {
		from: 'Clan Orb',
		role: 'the people making this',
		subject: 'Welcome to the alpha test',
		text: [
			'Thanks for trying the game this early. It’s an alpha test, so some of it is unfinished, some of it is broken, and ships and prices will keep changing.',
			'There’s 10,000 cr in with this letter, on top of what you started with. Spend it on whatever you like. Losing it all at dice counts as testing.',
			'If something breaks, or just isn’t any fun, tell whoever told you about the game, or anyone in Orb. We’d like to know.'
		],
		credits: 10_000,
		when: ({ introduced, day }) => introduced && day === 1
	},
	'first-job': {
		...WILMA,
		subject: 'Coffee',
		text: [
			'The landing crew sent me a thank-you card. In nine years they have never sent me a card. One of them drew a cup on it.',
			'So that’s you off to a good start. If anyone on a mission board offers you more than a job seems worth, read it again before you take it.',
			'Dock nine is yours whenever it’s free. It’s never free, but ask anyway.'
		]
	},
	'first-loss': {
		...WILMA,
		subject: 'Heard about your ship',
		text: [
			'News gets back here fast, mostly because I ask. I’m glad you’re in one piece, even if the ship wasn’t.',
			'Everyone loses one. Next time it goes badly, turn around and leave while the engines still work. Nobody out there is keeping score, and if they are, they’re no fun at parties.',
			'An outfitter can sell you an escape pod. I’d look into it.'
		],
		when: ({ record }) => !!record.timesDestroyed
	},
	relay: {
		from: 'Odile Ferrant',
		role: 'Relay engineer',
		subject: 'Still on',
		text: [
			'The relay hasn’t so much as flickered since we put the core back. I check it every morning anyway. Habit.',
			'Mallory wrote to the relay office to ask for her crate back. Only the crate. They sent it to her.',
			'If you ever pass a relay and your bearings come up clean, that’s partly you. I thought someone should say so in writing.'
		],
		when: ({ bits }) => bits.includes('relay-3')
	},
	pip: {
		from: 'Pip',
		role: 'Stowaway, retired',
		subject: 'QUESTIONS',
		text: [
			'Hi it’s Pip from the hold. My aunt says I can write to you if I do my homework first, and I did most of it.',
			'1. How old do you have to be to have a ship. 2. Do you get to name it. 3. Is it true you can fall asleep and the ship keeps going, because my aunt says no and I think she’s wrong.',
			'You don’t have to write back, I know you’re busy. I’m going to be a pilot in about six years so please leave some space for me.'
		],
		when: ({ bits }) => bits.includes('stowaway-2')
	}
};

const LETTER_IDS = Object.keys(LETTERS) as LetterId[];

export const isLetter = (value: unknown): value is LetterId =>
	typeof value === 'string' && Object.hasOwn(LETTERS, value);

/** A pilot's mail with a letter added, unless they've had it before. */
export const withLetter = (mail: ReceivedLetter[], id: LetterId, day: number): ReceivedLetter[] =>
	mail.some((had) => had.id === id) ? mail : [...mail, { id, day, read: false }];

/** A pilot's save with every letter they're due by now. */
export function withMail(save: PilotSave): PilotSave {
	const due = LETTER_IDS.filter((id) => LETTERS[id].when?.(save));
	const mail = due.reduce((mail, id) => withLetter(mail, id, save.day), save.mail);
	return mail === save.mail ? save : { ...save, mail };
}

export const newMail = (before: PilotSave, after: PilotSave): LetterId[] =>
	after.mail.flatMap(({ id }) => (before.mail.some((had) => had.id === id) ? [] : [id]));

export const unreadIn = (mail: ReceivedLetter[]): number => mail.filter(({ read }) => !read).length;

/** What a pilot hears when letters have been sent to them. */
export function mailNote(letters: LetterId[]): string {
	const credits = letters.reduce((sum, id) => sum + (LETTERS[id].credits ?? 0), 0);
	const enclosed = credits ? `, with ${formatCredits(credits)} inside` : '';
	return letters.length === 1
		? `There’s a letter for you from ${LETTERS[letters[0]].from}${enclosed}. Any Port authority that takes mail has it.`
		: `There are ${letters.length} letters for you${enclosed}. Any Port authority that takes mail has them.`;
}

/** Reads saved mail. Letters that are no longer in the game are left out. */
export function readMail(value: unknown): ReceivedLetter[] {
	if (!Array.isArray(value)) return [];
	const mail = new Map<LetterId, ReceivedLetter>();
	for (const letter of value) {
		if (!isObject(letter) || !isLetter(letter.id)) continue;
		const { id, day, read } = letter;
		mail.set(id, {
			id,
			day: typeof day === 'number' && day >= 1 ? Math.floor(day) : 1,
			read: read === true
		});
	}
	return [...mail.values()];
}
