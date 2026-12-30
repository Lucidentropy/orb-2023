import { hashText } from '$lib/orbitalVelocity/random';
import type {
	BarNote,
	HailSaid,
	MailId,
	NoteKind,
	PilotSave,
	ReceivedLetter,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import type { Heard, LanguageId, Voice } from '$lib/types/ovLanguages';
import { heard, isLanguage, LANGUAGES, overheard } from './languages';
import { isObject } from './lookTuning';
import { letterOf } from './mail';
import { SYSTEMS } from './systems';

/** How many notes a pilot can keep, how long one can be, and how many a crew translates. */
export const NOTES = { most: 100, longest: 1200, atOnce: 3 };

export const NOTE_KINDS: Record<NoteKind, string> = {
	run: 'Trade run',
	price: 'Price',
	event: 'Event',
	sighting: 'Sighting',
	talk: 'Small talk',
	letter: 'Letter',
	hail: 'Hail'
};

/** What someone said, as a pilot who knows this much of its language makes it out. */
export function madeOut(
	{ text, language, common }: Pick<BarNote, 'text' | 'language' | 'common'>,
	languages: PilotSave['languages']
): Heard[] {
	if (!language) return [{ text, foreign: false }];
	const skill = languages[language] ?? 0;
	return common ? heard(text, { language, common }, skill) : overheard(text, language, skill);
}

/** What the pilot can read in a note, all of it once someone has translated it. */
export const textOf = (note: BarNote, languages: PilotSave['languages']): string =>
	note.translated
		? note.text
		: madeOut(note, languages)
				.map(({ text }) => text)
				.join('');

/** Every system by its name and the names of its ports. */
const PLACES = new Map(
	SYSTEMS.flatMap((system) =>
		[system, ...system.objects.filter(({ landable }) => landable)].map(
			({ name }) => [name, system] as const
		)
	)
);
const PLACE_NAMES = new RegExp(
	`(?<![\\p{L}\\p{N}])(?:${[...PLACES.keys()]
		.toSorted((a, b) => b.length - a.length)
		.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
		.join('|')})(?![\\p{L}\\p{N}])`,
	'gu'
);

/**
 * The systems a note mentions, by their own name or a port's, that the pilot can make out. The ones
 * it's about come first, in the order they were meant.
 */
export function placesIn(note: BarNote, languages: PilotSave['languages']): StarSystem[] {
	const named = (textOf(note, languages).match(PLACE_NAMES) ?? []).map((name) => PLACES.get(name)!);
	const about = named
		.filter(({ id }) => note.systems.includes(id))
		.toSorted((a, b) => note.systems.indexOf(a.id) - note.systems.indexOf(b.id));
	return [...new Set([...about, ...named])];
}

/** The notes with a new one added. When they're full the oldest that isn't pinned goes, or null if all of them are. */
export function withNote(notes: BarNote[], note: BarNote): BarNote[] | null {
	if (notes.length < NOTES.most) return [...notes, note];
	const oldest = notes.find(({ pinned }) => !pinned);
	return oldest ? [...notes.filter((kept) => kept !== oldest), note] : null;
}

/** The notes in a language that someone who speaks it would translate, newest first. */
export const toTranslate = (
	{ notes, languages }: Pick<PilotSave, 'notes' | 'languages'>,
	language: LanguageId
): BarNote[] =>
	notes
		.filter((note) => note.language === language && textOf(note, languages) !== note.text)
		.reverse()
		.slice(0, NOTES.atOnce);

/** How long ago a note was written down. */
export function ageOf(note: BarNote, day: number): string {
	const days = day - note.day;
	if (days <= 0) return 'Today';
	return days === 1 ? 'Yesterday' : `${days.toLocaleString('en-US')} days ago`;
}

/** Whether the pilot can't tell yet what a note is about. */
export const isUnclear = (note: BarNote, languages: PilotSave['languages']): boolean =>
	textOf(note, languages) !== note.text && !placesIn(note, languages).length;

/** A note's label, which doesn't give away what the pilot can't read yet. */
export function labelOf(note: BarNote, languages: PilotSave['languages']): string {
	if (note.from) return `${NOTE_KINDS[note.kind]} from ${note.from}`;
	return note.language && isUnclear(note, languages)
		? `Something in ${LANGUAGES[note.language].name}`
		: NOTE_KINDS[note.kind];
}

const short = (value: unknown, most: number): value is string =>
	typeof value === 'string' && !!value && value.length <= most;

const isCommon = (value: unknown): value is Voice['common'] =>
	value === 'fluent' || value === 'some' || value === 'none';

const cut = (text: string): string =>
	text.length > NOTES.longest ? `${text.slice(0, NOTES.longest - 1)}…` : text;

export const letterNoteId = (letter: MailId): string => `letter:${letter}`;

/** A letter as a note, copied down at a port's post office. A very long one is cut short. */
export const noteFromLetter = (
	letter: ReceivedLetter,
	port: SystemObject,
	system: StarSystem
): Omit<BarNote, 'day'> => ({
	id: letterNoteId(letter.id),
	kind: 'letter',
	from: letterOf(letter).from,
	text: cut(letterOf(letter).text.join('\n\n')),
	language: null,
	translated: false,
	systems: [],
	where: `${port.name}, ${system.name}`
});

/** The same for everyone with this name who says the same thing. */
export const hailNoteId = ({ from, said }: Pick<HailSaid, 'from' | 'said'>): string =>
	`hail:${hashText(`${from}:${said}`)}`;

/**
 * What a ship or a port said when it was hailed as a note, or null if it makes no sense. Only the
 * pilot's own browser knows what was said, and nobody else sees their notes, so it's taken on trust.
 */
export function noteFromHail(
	{ said, from, voice, translated }: Record<string, unknown>,
	system: StarSystem
): Omit<BarNote, 'day'> | null {
	if (!short(said, NOTES.longest) || !short(from, 100)) return null;
	const { language, common } = isObject(voice) ? voice : {};
	const foreign = isLanguage(language) && isCommon(common) && common !== 'fluent';
	return {
		id: hailNoteId({ from, said }),
		kind: 'hail',
		from,
		text: said,
		language: foreign ? language : null,
		...(foreign ? { common } : {}),
		translated: translated === true,
		systems: [],
		where: system.name
	};
}

/** Reads saved notes. Any that don't make sense are left out. */
export function readNotes(value: unknown): BarNote[] {
	if (!Array.isArray(value)) return [];
	const notes = new Map<string, BarNote>();
	for (const note of value) {
		if (!isObject(note)) continue;
		const { id, kind, from, text, language, common, translated, systems, where, day, pinned } =
			note;
		if (!short(id, 100) || !short(text, NOTES.longest) || !short(where, 100)) continue;
		if (typeof kind !== 'string' || !Object.hasOwn(NOTE_KINDS, kind)) continue;
		notes.set(id, {
			id,
			kind: kind as NoteKind,
			...(short(from, 100) ? { from } : {}),
			text,
			language: isLanguage(language) ? language : null,
			...(isCommon(common) ? { common } : {}),
			translated: translated === true,
			systems: Array.isArray(systems)
				? systems.filter((system): system is string => short(system, 100)).slice(0, 4)
				: [],
			where,
			day: typeof day === 'number' && day >= 1 ? Math.floor(day) : 1,
			...(pinned === true ? { pinned } : {})
		});
	}
	return [...notes.values()].slice(0, NOTES.most);
}
