import type { BarNote, NoteKind, PilotSave, StarSystem } from '$lib/types/orbitalVelocity';
import type { Heard, LanguageId } from '$lib/types/ovLanguages';
import { isLanguage, LANGUAGES, overheard } from './languages';
import { isObject } from './lookTuning';
import { findSystem } from './systems';

/** How many notes a pilot can keep, how long one can be, and how many a crew translates. */
export const NOTES = { most: 40, longest: 400, atOnce: 3 };

export const NOTE_KINDS: Record<NoteKind, string> = {
	run: 'Trade run',
	price: 'Price',
	event: 'Event',
	sighting: 'Sighting',
	talk: 'Small talk'
};

/** What someone in a bar said, as a pilot who knows this much of its language makes it out. */
export const madeOut = (
	{ text, language }: Pick<BarNote, 'text' | 'language'>,
	languages: PilotSave['languages']
): Heard[] =>
	language ? overheard(text, language, languages[language] ?? 0) : [{ text, foreign: false }];

/** What the pilot can read in a note, all of it once someone has translated it. */
export const textOf = (note: BarNote, languages: PilotSave['languages']): string =>
	note.translated
		? note.text
		: madeOut(note, languages)
				.map(({ text }) => text)
				.join('');

/** The systems a note is about that the pilot can make out the name of. */
export function placesIn(note: BarNote, languages: PilotSave['languages']): StarSystem[] {
	const said = textOf(note, languages);
	return note.systems.flatMap((id) => {
		const system = findSystem(id);
		return system && said.includes(system.name) ? [system] : [];
	});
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
export const labelOf = (note: BarNote, languages: PilotSave['languages']): string =>
	note.language && isUnclear(note, languages)
		? `Something in ${LANGUAGES[note.language].name}`
		: NOTE_KINDS[note.kind];

const short = (value: unknown, most: number): value is string =>
	typeof value === 'string' && !!value && value.length <= most;

/** Reads saved notes. Any that don't make sense are left out. */
export function readNotes(value: unknown): BarNote[] {
	if (!Array.isArray(value)) return [];
	const notes = new Map<string, BarNote>();
	for (const note of value) {
		if (!isObject(note)) continue;
		const { id, kind, text, language, translated, systems, where, day } = note;
		if (!short(id, 100) || !short(text, NOTES.longest) || !short(where, 100)) continue;
		if (typeof kind !== 'string' || !Object.hasOwn(NOTE_KINDS, kind)) continue;
		notes.set(id, {
			id,
			kind: kind as NoteKind,
			text,
			language: isLanguage(language) ? language : null,
			translated: translated === true,
			systems: Array.isArray(systems)
				? systems.filter((system): system is string => short(system, 100)).slice(0, 4)
				: [],
			where,
			day: typeof day === 'number' && day >= 1 ? Math.floor(day) : 1
		});
	}
	return [...notes.values()].slice(0, NOTES.most);
}
