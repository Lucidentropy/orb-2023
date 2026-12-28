// Both the page loader and room import this same in-memory adapter through Vite.
export const storage = {
	pilots: new Map(),
	options: new Map(),
	reads: [],
	writes: [],
	copies: [],
	down: false,
	reset() {
		this.down = this.copiesDown = false;
		this.pilots.clear();
		this.options.clear();
		this.reads.length = this.writes.length = this.copies.length = 0;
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

export async function claimGameSave(id, slug, claim) {
	const saved = await getGameSave(id, slug);
	if (saved) storage.pilots.set(id, { ...saved, claim });
	return saved;
}

const held = (id, claim) => !storage.pilots.get(id) || storage.pilots.get(id).claim === claim;

export async function copyGameSave(id) {
	if (storage.copiesDown) throw new Error('There’s no table for copies');
	keep(id, false);
}

function keep(pilot, replaced) {
	const save = structuredClone(storage.pilots.get(pilot));
	delete save.claim;
	const id = String(storage.copies.length + 1);
	storage.copies.push({ id, pilot, createdAt: new Date(), replaced, save });
}

export async function addSentCopy(pilot, slug, save, createdAt, sentFrom) {
	storage.copies = storage.copies.filter((one) => one.pilot !== pilot || !one.sentAt);
	const id = '1000';
	const sentAt = new Date();
	storage.copies.push({ id, pilot, createdAt, replaced: false, sentAt, sentFrom, save });
}

export const listGameCopies = async (id) =>
	storage.copies.filter(({ pilot }) => pilot === id).reverse();

export async function restoreGameCopy(id, slug, copyId) {
	const copy = storage.copies.find((one) => one.pilot === id && one.id === copyId);
	if (!copy) return null;
	keep(id, true);
	storage.pilots.set(id, copy.save);
	return copy.createdAt;
}

export async function touchGameSave(id, slug, claim) {
	if (storage.down) throw new Error('The database is down');
	return held(id, claim);
}

export async function writeGameSave(id, slug, save, claim) {
	if (storage.down) throw new Error('The database is down');
	if (!held(id, claim)) return false;
	const copy = structuredClone(save);
	storage.writes.push({ id, slug, save: copy });
	storage.pilots.set(id, { ...copy, claim });
	return true;
}
