import { movesOf } from '$lib/data/orbitalVelocity/partMoves';
import type { MeshReply, MeshRequest } from './shipMeshWorker';

export type BuiltMesh = Extract<MeshReply, { shape: unknown }>;

/** The most workers that build ships at once, leaving a core for the page. */
const MOST_THREADS = 4;

interface Thread {
	worker: Worker;
	busy: number;
}

let threads: Thread[] | null = null;
let failed = typeof Worker === 'undefined';
let next = 0;
const waiting = new Map<number, (reply: BuiltMesh | null) => void>();

function giveUp(reason: unknown) {
	if (failed) return;
	console.warn('[orbital-velocity] building ships on the page instead:', reason);
	failed = true;
	for (const { worker } of threads ?? []) worker.terminate();
	threads = null;
	for (const resolve of waiting.values()) resolve(null);
	waiting.clear();
}

function startThreads(): Thread[] | null {
	if (threads || failed) return threads;
	const count = Math.max(1, Math.min(MOST_THREADS, (navigator.hardwareConcurrency || 2) - 1));
	threads = Array.from({ length: count }, () => {
		const worker = new Worker(new URL('./shipMeshWorker.ts', import.meta.url), {
			type: 'module'
		});
		const thread = { worker, busy: 0 };
		worker.onerror = (event) => giveUp(event.message || 'the worker failed to start');
		worker.onmessage = ({ data }: MessageEvent<MeshReply>) => {
			thread.busy--;
			const resolve = waiting.get(data.id);
			waiting.delete(data.id);
			if ('failed' in data) console.warn('[orbital-velocity] ship built on the page:', data.failed);
			resolve?.('failed' in data ? null : data);
		};
		return thread;
	});
	return threads;
}

/** Builds a ship's shape and mesh in a worker, or gives null where that can't be done. */
export function buildShipInWorker(
	request: Omit<MeshRequest, 'id' | 'moves'>
): Promise<BuiltMesh | null> {
	const pool = startThreads();
	if (!pool) return Promise.resolve(null);
	const thread = pool.reduce((least, one) => (one.busy < least.busy ? one : least));
	const id = next++;
	return new Promise((resolve) => {
		try {
			thread.worker.postMessage({ ...request, id, moves: movesOf(request.ship) } satisfies MeshRequest);
			thread.busy++;
			waiting.set(id, resolve);
		} catch {
			resolve(null);
		}
	});
}
