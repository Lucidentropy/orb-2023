import type {
	FixedReport,
	Letter,
	LetterId,
	PilotSave,
	ReceivedLetter
} from '$lib/types/orbitalVelocity';
import { formatCredits } from './goods';
import { SUMMARY_LENGTH } from './issueReports';
import { GRUDGE } from './lentClipper';
import { isObject } from './lookTuning';

/** What each fixed report pays, in credits: about as much as a mission. */
export const BOUNTY = 5000;

const INES = { from: 'Ines Okoro', role: 'Postmaster, Mail Corps' };
const FEDERATION = { from: 'Terran Federation', role: 'Bureau of Bug Control' };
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
	tester: {
		from: 'Clan Orb',
		role: 'the people making this',
		subject: 'You’re a tester now',
		text: [
			'Your account has the tester flag, so you have a few things other pilots don’t. Thank you for your time!',
			'Press Q while you’re flying and select Tester. Change ship puts you in any of ten ready-made ships, and this replaces your current ship. These ships generally represent basic prototypes of gameplay styles with expected outfitting, or are for specific tests. Avoid this menu if you want a vanilla experience.',
			'Give credits gives you 10,000 credits. Give cards gets you half of Arcadian Stars so you can test mid-game card battles. Reset factions makes everyone forget what you did, and Return to home system initiates a hyperspace jump back to the origin system.',
			'As a tester, you have the ability to jump to any destination on the map by right-clicking it or pressing the Tester Jump button. Avoid this feature if you want a vanilla experience.',
			'Every Mission center has a purple Tester Missions tab that starts any mission in the game.',
			'The Report issue button is on your bottom right. Please abuse this for any trivial or serious issue you have. I can react to these quickly, they give me all the info I need to make polished improvements from your feedback, and nothing gets missed.'
		],
		when: ({ introduced }, rights) => introduced && rights.includes('test')
	},
	'tester-careers': {
		from: 'Clan Orb',
		role: 'the people making this',
		subject: 'Purple buttons and ship classes',
		text: [
			'Buttons in purple are only there for testers. If you see one, other pilots don’t have it.',
			'You can also see the Ship classes page. Open the Ship catalog under Star guides and select Ship classes. It shows what each ship is meant for, so if you have thoughts on how a ship should be designed, please share them.'
		],
		when: ({ introduced }, rights) => introduced && rights.includes('test')
	},
	editor: {
		from: 'Clan Orb',
		role: 'the people making this',
		subject: 'You’re an OV Editor',
		text: [
			'You can now change the names, descriptions and other texts in the game.',
			'How: open the Codex and go to any page, such as a ship, a shipmaker or a faction. Turn off As a player at the top, then press Edit. Anything pink is an editor or tuner tool, and players don’t see it.',
			'Each page also has a Story, which can be as long as you like.',
			'A change is saved when you leave the field, and it’s live for everyone right away. Put back returns one text to the game’s own, and Earlier changes lists what was changed and lets you undo it. So don’t worry about breaking anything.',
			'You can’t change prices, stats or other numbers.'
		],
		when: ({ introduced }, rights) => introduced && rights.includes('text')
	},
	tuner: {
		from: 'Clan Orb',
		role: 'the people making this',
		subject: 'You’re an OV Tuner',
		text: [
			'You can now change the numbers in the game: prices, ship stats, weapons and more.',
			'How: open the Codex, go to a page, turn off As a player at the top and press Edit. Pages without numbers have no Edit button. A change is saved when you leave the field. Put back returns a number to the game’s own, and Earlier changes lets you undo.',
			'Ship Studio, on the title screen, has sliders for ships, a test flight, and tools to move parts and add wear and dirt. Nothing there counts until you press Save.',
			'Either way, what you save is live for everyone right away, so go in small steps.',
			'Anything pink is an editor or tuner tool, and players don’t see it. Names and texts are for editors.'
		],
		when: ({ introduced }, rights) => introduced && rights.includes('tune')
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
			'Some outfitters sell escape pods. I’d look into it.'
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
	},
	'clipper-papers': {
		from: 'Registry of Ships',
		role: 'Muster office',
		subject: 'Your Clipper',
		text: [
			'You haven’t asked us anything, but a Clipper has changed hands and we like our files tidy.',
			'Nobody has reported it stolen. We checked twice, because the owner on its papers is a Mr Peach of no address, who bought it in cash nine years ago.',
			'We did write to the man who is usually seen in it, a Lucan Vey. He says he has never owned a Clipper and would like us to stop writing. To report it he’d have to come to our office, and there are four people here with questions for him.',
			'So as far as we’re concerned it’s yours. You can fly it and you can store it. You can’t sell it, as Mr Peach would have to sign.'
		],
		when: ({ grudge, day }) => !!grudge && day >= grudge.since + GRUDGE.letter
	}
};

function bountyLetter(reports: FixedReport[], each: number): Letter {
	const one = reports.length === 1;
	const credits = reports.length * each;
	return {
		...FEDERATION,
		subject: one
			? `Stipend notice: bug #${reports[0].id} eliminated`
			: `Stipend notice: ${reports.length} bugs eliminated`,
		text: [
			`Citizen: this notice confirms that the Terran Federation has received, reviewed and closed the following bug ${one ? 'report' : 'reports'}, filed by you while in good standing:`,
			...reports.map(({ id, summary }) => `#${id}: “${summary}”`),
			one
				? 'The bug has been located and eliminated. The affected sector is now certified free of bugs.'
				: 'All bugs listed have been located and eliminated. The affected sectors are now certified free of bugs.',
			`In recognition of your service in the war on bugs, the Federation has approved a stipend of ${formatCredits(each)}${one ? '' : ` for each bug, for a total of ${formatCredits(credits)}`}. It is enclosed.`,
			'Should you see another bug, do not approach it. It is every citizen’s duty to report bugs. Reporting is voluntary, and your participation has been noted.',
			'Thank you for your service, Citizen. The only good bug is a closed bug.'
		],
		credits
	};
}

/** What a letter in a pilot's mailbox says. */
export const letterOf = (letter: ReceivedLetter): Letter =>
	'reports' in letter ? bountyLetter(letter.reports, letter.each) : LETTERS[letter.id];

const LETTER_IDS = Object.keys(LETTERS) as LetterId[];

export const isLetter = (value: unknown): value is LetterId =>
	typeof value === 'string' && Object.hasOwn(LETTERS, value);

/** A pilot's mail with a letter added, unless they've had it before. */
export const withLetter = (mail: ReceivedLetter[], id: LetterId, day: number): ReceivedLetter[] =>
	mail.some((had) => had.id === id) ? mail : [...mail, { id, day, read: false }];

/** A pilot's save with every letter they're due by now. Admins get none about what an account may do. */
export function withMail(save: PilotSave, rights: readonly string[] = []): PilotSave {
	const told = rights.includes('admin') ? [] : rights;
	const due = LETTER_IDS.filter((id) => LETTERS[id].when?.(save, told));
	const mail = due.reduce((mail, id) => withLetter(mail, id, save.day), save.mail);
	return mail === save.mail ? save : { ...save, mail };
}

export const newMail = (before: PilotSave, after: PilotSave): LetterId[] =>
	after.mail.flatMap(({ id }) =>
		!isLetter(id) || before.mail.some((had) => had.id === id) ? [] : [id]
	);

/** One letter for all of a pilot's fixed reports that no earlier one was about, or null if there are none. */
export function bountyMail({ mail, day }: PilotSave, fixed: FixedReport[]): ReceivedLetter | null {
	const had = new Set(
		mail.flatMap((letter) => ('reports' in letter ? letter.reports.map(({ id }) => id) : []))
	);
	const reports = fixed.filter(({ id }) => !had.has(id));
	return reports.length
		? { id: `bounty-${reports[0].id}`, day, read: false, reports, each: BOUNTY }
		: null;
}

export const unreadIn = (mail: ReceivedLetter[]): number => mail.filter(({ read }) => !read).length;

/** What a pilot hears when letters have been sent to them. */
export function mailNote(letters: LetterId[]): string {
	const credits = letters.reduce((sum, id) => sum + (LETTERS[id].credits ?? 0), 0);
	const enclosed = credits ? `, with ${formatCredits(credits)} inside` : '';
	return letters.length === 1
		? `There’s a letter for you from ${LETTERS[letters[0]].from}${enclosed}. Any Port authority that takes mail has it.`
		: `There are ${letters.length} letters for you${enclosed}. Any Port authority that takes mail has them.`;
}

/** What a pilot hears when their reports have been fixed. */
export const bountyNote = (letter: ReceivedLetter): string =>
	`Something you reported is fixed. There’s a letter for you from the ${FEDERATION.from}, with ${formatCredits(letterOf(letter).credits ?? 0)} inside. Any Port authority that takes mail has it.`;

function readReports(value: unknown): FixedReport[] {
	if (!Array.isArray(value)) return [];
	const reports = new Map<number, FixedReport>();
	for (const report of value) {
		if (!isObject(report)) continue;
		const { id, summary } = report;
		if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) continue;
		if (typeof summary !== 'string') continue;
		reports.set(id, { id, summary: summary.slice(0, SUMMARY_LENGTH) });
	}
	return [...reports.values()];
}

/** Reads saved mail. Letters that are no longer in the game are left out. */
export function readMail(value: unknown): ReceivedLetter[] {
	if (!Array.isArray(value)) return [];
	const mail = new Map<string, ReceivedLetter>();
	for (const letter of value) {
		if (!isObject(letter)) continue;
		const { id } = letter;
		const reports = readReports(letter.reports);
		const sent = {
			day: typeof letter.day === 'number' && letter.day >= 1 ? Math.floor(letter.day) : 1,
			read: letter.read === true
		};
		if (isLetter(id)) mail.set(id, { id, ...sent });
		else if (reports.length) {
			const first = `bounty-${reports[0].id}` as const;
			const each = typeof letter.each === 'number' && letter.each > 0 ? letter.each : BOUNTY;
			mail.set(first, { id: first, ...sent, reports, each });
		}
	}
	return [...mail.values()];
}
