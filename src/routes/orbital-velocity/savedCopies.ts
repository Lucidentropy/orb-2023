const STORAGE_KEY = 'orbital-velocity:copies';
/** The last copy of each day played is kept, for this many days. */
const MOST_COPIES = 3;
const MOST_ACCOUNTS = 4;

/** A copy of a pilot from the server, which can't be read or changed here. */
export interface SavedCopy {
	at: number;
	copy: string;
}

interface Kept {
	name: string;
	/** The newest first. */
	copies: SavedCopy[];
}

const isCopy = (value: SavedCopy | null): value is SavedCopy =>
	typeof value?.at === 'number' && typeof value.copy === 'string';

function read(): Record<string, Kept> {
	try {
		const saved: Record<string, Kept> | null = JSON.parse(
			localStorage.getItem(STORAGE_KEY) ?? 'null'
		);
		return Object.fromEntries(
			Object.entries(saved ?? {}).flatMap(([id, kept]) => {
				const copies = Array.isArray(kept?.copies) ? kept.copies.filter(isCopy) : [];
				return copies.length ? [[id, { name: String(kept.name), copies }]] : [];
			})
		);
	} catch {
		return {};
	}
}

const dayOf = ({ at }: SavedCopy) => new Date(at).toDateString();

/** Keeps a copy in the browser, in place of an earlier one from the same day. */
export function storeCopy(id: string, name: string, latest: SavedCopy): void {
	const all = read();
	const older = (all[id]?.copies ?? []).filter((one) => dayOf(one) !== dayOf(latest));
	const others = Object.entries(all)
		.filter(([other]) => other !== id)
		.sort(([, a], [, b]) => b.copies[0].at - a.copies[0].at)
		.slice(0, MOST_ACCOUNTS - 1);
	const kept: Kept = { name, copies: [latest, ...older].slice(0, MOST_COPIES) };
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries([[id, kept], ...others])));
	} catch {
		// The browser has no room or doesn't allow it. The server has the pilot either way.
	}
}

/** The same, once the browser has a moment. */
export function storeCopySoon(id: string, name: string, latest: SavedCopy): void {
	const store = () => storeCopy(id, name, latest);
	if ('requestIdleCallback' in window) requestIdleCallback(store, { timeout: 5000 });
	else setTimeout(store);
}

/** The copies in this browser: the account's own, then those from other accounts, with their names. */
export function copiesFor(id: string): (SavedCopy & { name: string | null })[] {
	const { [id]: own, ...others } = read();
	return [
		...(own?.copies ?? []).map((one) => ({ ...one, name: null })),
		...Object.values(others).flatMap(({ name, copies }) => copies.map((one) => ({ ...one, name })))
	];
}

/** Sends a copy in for an admin to look at. Throws with what to tell the player if that fails. */
export async function sendCopy(copy: string): Promise<void> {
	const res = await fetch('/api/orbital-velocity/pilot-copy', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ copy }),
		signal: AbortSignal.timeout(15_000)
	}).catch(() => null);
	if (res?.ok) return;
	const { message } = (await res?.json().catch(() => null)) ?? {};
	throw new Error(message ?? 'That didn’t go through. Try again in a bit.');
}
