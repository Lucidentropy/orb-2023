import { SESSION_PARAM } from '$lib/data/orbitalVelocity/sandbox';

const inMemory = new Map<string, string>();

const untilClosed: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
	getItem: (key) => inMemory.get(key) ?? null,
	setItem: (key, value) => void inMemory.set(key, value),
	removeItem: (key) => void inMemory.delete(key)
};

/** Where the browser keeps what the player chose. A session of the Sandbox starts with nothing and leaves nothing. */
export const browserStorage = () =>
	new URLSearchParams(location.search).has(SESSION_PARAM) ? untilClosed : localStorage;
