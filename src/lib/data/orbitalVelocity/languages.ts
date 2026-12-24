import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { FactionId, PilotSave } from '$lib/types/orbitalVelocity';
import type { Heard, Language, LanguageId, Speech, Voice } from '$lib/types/ovLanguages';
import { isObject } from './lookTuning';

export const LANGUAGES: Record<LanguageId, Language> = {
	signal: {
		id: 'signal',
		name: 'Fleet Signal',
		about: 'Navy shorthand that grew up into a language. Clipped, loud and hard to mishear.',
		starts: ['ka', 'tor', 'dek', 'bra', 'vik', 'sto', 'ant'],
		middles: ['ro', 'ta', 'ke', 'li'],
		ends: ['k', 'tac', 'rin', 'do', 'x', 'nor']
	},
	shoal: {
		id: 'shoal',
		name: 'Shoalspeak',
		about:
			'Drill-floor talk from the Far Shoals. The miners and the company they threw out both use it.',
		starts: ['gro', 'mu', 'dru', 'ha', 'bol', 'oru', 'shu'],
		middles: ['ga', 'mo', 'lu', 'dda'],
		ends: ['m', 'sh', 'gan', 'ru', 'b', 'olt']
	},
	ledger: {
		id: 'ledger',
		name: 'Ledger',
		about: 'What Tally’s families haggle in when they’d rather the customer didn’t follow.',
		starts: ['si', 'fen', 'zho', 'li', 'par', 'tse', 'mei'],
		middles: ['na', 'zi', 'lo', 'ri'],
		ends: ['n', 'si', 'fa', 'lin', 'o', 'zu']
	},
	registry: {
		id: 'registry',
		name: 'Old Registry',
		about:
			'The language of the old government. Officials and scientists still write in it, to be sure of being misunderstood.',
		starts: ['prae', 'cor', 'sil', 'val', 'in', 'ner', 'qua'],
		middles: ['ti', 've', 'li', 'du'],
		ends: ['um', 'is', 'ora', 'ent', 'us', 'ae']
	},
	relay: {
		id: 'relay',
		name: 'Relay',
		about: 'Farcall’s operators made it up on long shifts. Hardly anyone else has the patience.',
		starts: ['ii', 'shae', 'wey', 'oo', 'lue', 'he', 'yth'],
		middles: ['la', 'we', 'ae', 'ih'],
		ends: ['l', 'ssi', 'ue', 'wen', 'o', 'th']
	},
	gutter: {
		id: 'gutter',
		name: 'Gutter cant',
		about: 'Bits of everyone else’s languages, stolen and never returned.',
		starts: ['skra', 'ji', 'nag', 'pok', 'chu', 'riz', 'vag'],
		middles: ['za', 'ki', 'bu', 'rra'],
		ends: ['t', 'zik', 'go', 'ch', 'uk', 'aj']
	}
};

export const LANGUAGE_IDS = Object.keys(LANGUAGES) as LanguageId[];

/** What each faction speaks. Most of its people have Common too. */
export const SPEECH: Record<FactionId, Speech> = {
	blue: { language: 'signal', fluent: 0.92, some: 0.07 },
	red: { language: 'shoal', fluent: 0.7, some: 0.2 },
	gold: { language: 'ledger', fluent: 0.88, some: 0.1 },
	white: { language: 'registry', fluent: 0.9, some: 0.08 },
	pirates: { language: 'gutter', fluent: 0.7, some: 0.2 },
	green: { language: 'registry', fluent: 0.94, some: 0.05 },
	rose: { language: 'relay', fluent: 0.6, some: 0.25 },
	teal: { language: 'shoal', fluent: 0.9, some: 0.08 }
};

export const LEARNING = {
	/** Skill runs from 0 to this, which is also the share of its words that a pilot knows. */
	most: 100,
	/** Skill the first lesson gives. Later ones give less, down to `least`. */
	lesson: 7,
	least: 1,
	/** Skill it takes before a pilot can try to say something. */
	speaks: 10,
	/** The chance that it goes down well, from none of the language to all of it. */
	odds: [0.1, 0.92] as [number, number],
	/** Standing gained when it does, and the most standing that talk alone can earn. */
	favor: 2,
	mostFavor: 25
};

/** The share of words that someone who only gets by in Common says in their own language. */
const SLIPS = 45;

const LEVELS: [number, string][] = [
	[0, 'None'],
	[1, 'A few words'],
	[20, 'Phrases'],
	[45, 'Getting by'],
	[70, 'Good'],
	[95, 'Fluent']
];

export const skillName = (skill: number): string => LEVELS.findLast(([from]) => skill >= from)![1];

/** What a pilot's skill comes to after one more lesson. */
export const afterLesson = (skill: number): number =>
	Math.min(
		LEARNING.most,
		skill + Math.max(LEARNING.least, Math.round(LEARNING.lesson * (1 - skill / LEARNING.most)))
	);

/** The chance that speaking someone's language wins them over, or 0 without enough of it to try. */
export function speakingOdds(skill: number): number {
	if (skill < LEARNING.speaks) return 0;
	const [low, high] = LEARNING.odds;
	return low + (high - low) * (skill / LEARNING.most);
}

/** What a ship's crew speaks. It follows from the ship, so it's the same every time. */
export function voiceOf(ship: string, faction: FactionId | null | undefined): Voice | null {
	if (!faction) return null;
	const { language, fluent, some } = SPEECH[faction];
	const roll = seededRandom(hashText(`speech:${ship}`))();
	return { language, common: roll < fluent ? 'fluent' : roll < fluent + some ? 'some' : 'none' };
}

const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}’]/gu, '');

/** How much of a language a pilot has to have to know a word of it, from 1 up. The same for everyone. */
const hardnessOf = (language: LanguageId, word: string): number =>
	(hashText(`known:${language}:${bare(word)}`) % LEARNING.most) + 1;

/** A word in another language. The same word always comes out the same. */
export function translated(language: LanguageId, word: string): string {
	const plain = bare(word);
	const { starts, middles, ends } = LANGUAGES[language];
	const random = seededRandom(hashText(`word:${language}:${plain}`));
	const pick = (list: string[]) => list[Math.floor(random() * list.length)];
	const said =
		pick(starts) + (plain.length > 6 ? pick(middles) : '') + (plain.length > 3 ? pick(ends) : '');
	return /^\p{Lu}/u.test(word) ? said[0].toUpperCase() + said.slice(1) : said;
}

/** Whether a word is a name, going by a number in it or a capital that isn't there to start a sentence. */
const isName = (word: string, starting: boolean): boolean =>
	/\p{N}/u.test(word) || (!starting && /^(?!I(’|$))\p{Lu}/u.test(word));

/** What a pilot makes of something said to them. Words they don't know stay in the speaker's language. */
export function heard(text: string, voice: Voice | null | undefined, skill: number): Heard[] {
	if (!voice || voice.common === 'fluent') return [{ text, foreign: false }];
	const { language, common } = voice;
	const parts: Heard[] = [];
	let starting = true;
	for (const piece of text.split(/([\p{L}\p{N}’]+)/u)) {
		if (!piece) continue;
		const last = parts.at(-1);
		if (last && !/\p{L}/u.test(piece)) {
			last.text += piece;
			starting = /[.?!:…]/.test(piece);
			continue;
		}
		const named = isName(piece, starting);
		starting = false;
		const slips = common === 'none' || hashText(`slip:${language}:${bare(piece)}`) % 100 < SLIPS;
		const foreign = slips && !named && hardnessOf(language, piece) > skill;
		const said = foreign ? translated(language, piece) : piece;
		if (last?.foreign === foreign) last.text += said;
		else parts.push({ text: said, foreign });
	}
	return parts;
}

export const heardText = (text: string, voice: Voice | null | undefined, skill: number): string =>
	heard(text, voice, skill)
		.map((part) => part.text)
		.join('');

const NUMBER = /^\d[\d,]*$/;
/** Digits as letters, so that every number gets a word of its own. */
const spelled = (number: string) =>
	number.replace(/\D/g, '').replace(/\d/g, (digit) => 'abcdefghij'[Number(digit)]);

/**
 * What a pilot makes of something they overhear in another language. Unlike with `heard`, nobody
 * is slowing down for them, so names and numbers are lost on them too until they know enough.
 */
export function overheard(text: string, language: LanguageId, skill: number): Heard[] {
	const parts: Heard[] = [];
	for (const piece of text.split(/(\d[\d,]*|[\p{L}’]+)/u)) {
		if (!piece) continue;
		const last = parts.at(-1);
		const word = NUMBER.test(piece) ? spelled(piece) : piece;
		if (!/\p{L}/u.test(word)) {
			if (last) last.text += piece;
			else parts.push({ text: piece, foreign: false });
			continue;
		}
		const foreign = hardnessOf(language, word) > skill;
		const said = foreign ? translated(language, word) : piece;
		if (last?.foreign === foreign) last.text += said;
		else parts.push({ text: said, foreign });
	}
	return parts;
}

/** Words people out here use, for lessons to teach. */
const VOCABULARY =
	'hello ship cargo fuel friend trouble station planet moon star captain money price water ore food pirate navy home danger help safe quiet far near fast slow good bad day night work drink engine hull shield gun war peace trade buy sell yes no please thanks sorry behind ahead rock ice fire metal medicine passenger letter secret road gate storm luck family story song'.split(
		' '
	);

/** A word that a lesson taught and what it is in the language, or null if it was only practice. */
export function wordLearned(
	language: LanguageId,
	before: number,
	after: number
): { word: string; said: string } | null {
	const word = VOCABULARY.find((one) => {
		const hard = hardnessOf(language, one);
		return hard > before && hard <= after;
	});
	return word ? { word, said: translated(language, word) } : null;
}

export const isLanguage = (value: unknown): value is LanguageId =>
	typeof value === 'string' && Object.hasOwn(LANGUAGES, value);

/** How well a pilot speaks each language they've come across, from 0 for one they've only heard. */
export function readLanguages(value: unknown): PilotSave['languages'] {
	const known: PilotSave['languages'] = {};
	if (!isObject(value)) return known;
	for (const id of LANGUAGE_IDS) {
		const skill = value[id];
		if (typeof skill === 'number' && Number.isFinite(skill) && skill >= 0)
			known[id] = Math.min(LEARNING.most, Math.round(skill));
	}
	return known;
}
