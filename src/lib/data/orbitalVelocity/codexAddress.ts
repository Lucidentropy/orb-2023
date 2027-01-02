/** Where the Codex opens: a section, the entry in it, and how its ships are shown. */
export interface CodexStart {
	tab: string;
	id?: string;
	sort?: 'size' | 'class';
	display?: 'cards' | 'lineup';
}

/** What follows the Codex's address to open it there. Defaults are left out. */
export function codexSearch(start: CodexStart | undefined): string {
	if (!start) return '';
	const words = new URLSearchParams({ page: start.tab });
	if (start.id) words.set('id', start.id);
	if (start.sort === 'size') words.set('sort', 'size');
	if (start.display === 'lineup') words.set('display', 'lineup');
	return `?${words}`;
}

export function readCodexSearch(search: string): CodexStart | undefined {
	const words = new URLSearchParams(search);
	const tab = words.get('page');
	if (!tab) return undefined;
	return {
		tab,
		id: words.get('id') || undefined,
		sort: words.get('sort') === 'size' ? 'size' : 'class',
		display: words.get('display') === 'lineup' ? 'lineup' : 'cards'
	};
}
