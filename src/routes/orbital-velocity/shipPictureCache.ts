import { dev, version } from '$app/environment';

/** A Ships sheet saved in the browser: how far each ship reaches, and its picture. */
export interface SavedSheet<R> {
	key: string;
	at: number;
	reaches: R[];
	pictures: Blob[];
}

const DATABASE = 'orbital-velocity';
const STORE = 'ship-pictures';
/** How long a saved sheet is used for, in milliseconds. */
const KEPT = (dev ? 30 : 24 * 60) * 60 * 1000;
/** When the dev server last changed the page's code, after which saved sheets may be out of date. */
const CHANGED = 'ov-ship-pictures-changed';

if (import.meta.hot) {
	const changed = () => localStorage.setItem(CHANGED, String(Date.now()));
	import.meta.hot.on('vite:beforeUpdate', changed);
	import.meta.hot.on('vite:beforeFullReload', changed);
}

/** A key that changes with the build, the screen's pixel ratio and anything in `data`. */
export function sheetKey(data: unknown): string {
	const text = JSON.stringify(data);
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
	return `${version}|${window.devicePixelRatio || 1}|${(hash >>> 0).toString(36)}`;
}

function done<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

async function withStore<T>(
	mode: IDBTransactionMode,
	use: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
	const opening = indexedDB.open(DATABASE, 1);
	opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
	const db = await done(opening);
	try {
		return await done(use(db.transaction(STORE, mode).objectStore(STORE)));
	} finally {
		db.close();
	}
}

/** The sheet saved under `name`, if it was saved for `key` recently enough. */
export async function loadSheet<R>(name: string, key: string): Promise<SavedSheet<R> | null> {
	try {
		const saved = await withStore<SavedSheet<R> | undefined>('readonly', (store) =>
			store.get(name)
		);
		const since = Math.max(Date.now() - KEPT, Number(localStorage.getItem(CHANGED)) || 0);
		return saved && saved.key === key && saved.at > since ? saved : null;
	} catch {
		return null;
	}
}

/** Saves the pictures as they are now, with how far each ship reaches. */
export async function saveSheet<R>(
	name: string,
	key: string,
	reaches: R[],
	canvases: HTMLCanvasElement[]
): Promise<void> {
	try {
		const at = Date.now();
		const pictures = await Promise.all(
			canvases.map(
				(canvas) =>
					new Promise<Blob>((resolve, reject) =>
						canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))))
					)
			)
		);
		const sheet: SavedSheet<R> = { key, at, reaches, pictures };
		await withStore('readwrite', (store) => store.put(sheet, name));
	} catch (err) {
		console.warn('[orbital-velocity] ship pictures not saved:', err);
	}
}
