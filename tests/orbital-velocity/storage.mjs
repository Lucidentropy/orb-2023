// Both the page loader and room import this same in-memory adapter through Vite.
export const storage = {
	pilots: new Map(),
	options: new Map(),
	reads: [],
	writes: [],
	down: false,
	reset() {
		this.down = false;
		this.pilots.clear();
		this.options.clear();
		this.reads.length = this.writes.length = 0;
	}
};

export async function getGameSave(id, slug) {
	if (storage.down) throw new Error('The database is down');
	storage.reads.push(['pilot', id, slug]);
	return storage.pilots.get(id);
}

export async function getGameOptions(id, slug) {
	storage.reads.push(['options', id, slug]);
	return storage.options.get(id);
}

export async function touchGameSave() {
	if (storage.down) throw new Error('The database is down');
}

export async function writeGameSave(id, slug, save) {
	const copy = structuredClone(save);
	storage.writes.push({ id, slug, save: copy });
	storage.pilots.set(id, copy);
}
