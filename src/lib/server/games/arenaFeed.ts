import type { ArenaCommand } from '$lib/types/orbitalVelocity';

type Listener = (commands: ArenaCommand[]) => void;

/**
 * The games that are in the Arena. This file imports nothing that runs, as Vite would forget them
 * each time an import changed.
 */
const listeners = new Set<Listener>();

/** Hears every command until the returned function is called. */
export function listenToArena(listener: Listener): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

/** Sends commands to every game in the Arena. Returns how many there were. */
export function sendToArena(commands: ArenaCommand[]): number {
	for (const listener of listeners) listener(commands);
	return listeners.size;
}
