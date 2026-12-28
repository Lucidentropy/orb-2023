import type { CodexEntry, CodexSection } from './codexTypes';

/** A page of the Codex: an entry, or the list of a section's entries. */
export interface CodexPage {
	section: string;
	id?: string;
}

/** A piece of text, which leads somewhere if it's the name of another entry. */
export interface CodexPart {
	text: string;
	to?: CodexPage;
}

/** Sections whose names are names in running text too. "Water" or "Miner" could just be a word. */
const PROPER = [
	'ships',
	'makers',
	'factions',
	'regions',
	'systems',
	'places',
	'pilots',
	'crew',
	'weapons',
	'languages'
];

const keyOf = ({ section, id }: CodexPage) => `${section}:${id}`;
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SEPARATOR = /(, and |, )/;

/**
 * Finds the names of entries in the text of others. It only knows the entries it's given, so nothing
 * that a player can't see is ever linked.
 */
export function codexLinks(sections: CodexSection[]) {
	const names = new Map<string, CodexPage>();
	const proper = new Set<string>();
	for (const { id: section, entries } of sections)
		for (const { id, name } of entries) {
			if (!names.has(name)) names.set(name, { section, id });
			if (PROPER.includes(section) && name.length > 2) proper.add(name);
		}
	const longest = [...proper].sort((a, b) => b.length - a.length).map(escaped);
	const pattern = longest.length
		? new RegExp(`(?<![\\p{L}\\p{N}])(?:${longest.join('|')})(?![\\p{L}\\p{N}])`, 'gu')
		: null;

	/** Links in running text. A single word at the start of a sentence is left alone, as its capital means nothing. */
	function inText(text: string, self?: CodexPage): CodexPart[] {
		if (!pattern) return [{ text }];
		const parts: CodexPart[] = [];
		const linked = new Set<string>();
		let from = 0;
		for (const { 0: name, index } of text.matchAll(pattern)) {
			const to = names.get(name)!;
			const starts = /(^|[.!?:“]\s*)$/.test(text.slice(0, index));
			if (linked.has(name) || (starts && !name.includes(' '))) continue;
			if (self && keyOf(to) === keyOf(self)) continue;
			linked.add(name);
			if (index > from) parts.push({ text: text.slice(from, index) });
			parts.push({ text: name, to });
			from = index + name.length;
		}
		if (from < text.length) parts.push({ text: text.slice(from) });
		return parts;
	}

	/** Links in a list of names, such as a fact's value. */
	function inList(text: string, self?: CodexPage): CodexPart[] {
		const whole = names.get(text);
		if (whole) return [{ text, to: self && keyOf(whole) === keyOf(self) ? undefined : whole }];
		return text.split(SEPARATOR).flatMap((text) => {
			const to = names.get(text);
			return to ? [{ text, to }] : inText(text, self);
		});
	}

	let mentions: Map<string, Map<string, { page: CodexPage; name: string }>> | null = null;

	/** The other entries that name this one in their facts. */
	function mentionsOf(page: CodexPage, { facts }: CodexEntry) {
		if (!mentions) {
			mentions = new Map();
			for (const { id: section, entries } of sections)
				for (const entry of entries)
					for (const [, value] of entry.facts)
						for (const text of value.split(SEPARATOR)) {
							const to = names.get(text);
							if (!to || (to.section === section && to.id === entry.id)) continue;
							const found = mentions.get(keyOf(to)) ?? new Map();
							found.set(`${section}:${entry.id}`, {
								page: { section, id: entry.id },
								name: entry.name
							});
							mentions.set(keyOf(to), found);
						}
		}
		const named = new Set(facts.flatMap(([, value]) => value.split(SEPARATOR)));
		return [...(mentions.get(keyOf(page))?.values() ?? [])].filter(({ name }) => !named.has(name));
	}

	return { inText, inList, mentionsOf };
}

export type CodexLinks = ReturnType<typeof codexLinks>;
