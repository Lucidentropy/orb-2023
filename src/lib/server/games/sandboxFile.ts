import { watch } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { emptySandbox } from '$lib/data/orbitalVelocity/sandbox';
import type { SandboxScene } from '$lib/types/orbitalVelocity';
import { afterCommands } from './sandbox';

const FOLDER = 'data/orbital-velocity';
const NAME = 'sandbox.json';
const FILE = `${FOLDER}/${NAME}`;
/** Milliseconds that a change to the file is left to settle. */
const SETTLE = 40;

export async function readSandbox(): Promise<SandboxScene> {
	const text = await readFile(FILE, 'utf8').catch((err: NodeJS.ErrnoException) => {
		if (err.code === 'ENOENT') return '{}';
		throw err;
	});
	return { ...emptySandbox(), ...JSON.parse(text) };
}

/** Windows won't replace a file while another dev server is reading it, which is over in a moment. */
async function replaceFile(): Promise<void> {
	for (let left = 10; ; left--) {
		try {
			return await rename(`${FILE}.new`, FILE);
		} catch (err) {
			if (!left || (err as NodeJS.ErrnoException).code !== 'EPERM') throw err;
			await new Promise((resolve) => setTimeout(resolve, 20));
		}
	}
}

let last: Promise<unknown> = Promise.resolve();

const NOTE_LENGTH = 200;

/**
 * Changes the scene and saves it, after whatever is already being saved. A change from outside the
 * game is marked as one, with a `note` that stays until the next. A note can come without commands.
 */
export function changeSandbox(
	commands: unknown,
	{ note, inGame }: { note?: unknown; inGame: boolean }
): Promise<SandboxScene> {
	const next = last
		.catch(() => {})
		.then(async () => {
			const before = await readSandbox();
			const only = commands === undefined && note !== undefined;
			const scene = only ? before : afterCommands(before, commands);
			if (!inGame) {
				const said = note === undefined ? scene.status?.note : note;
				scene.status = { note: String(said ?? '').slice(0, NOTE_LENGTH), at: Date.now() };
			}
			await mkdir(FOLDER, { recursive: true });
			// Moved into place, so that nobody reads half of it.
			await writeFile(`${FILE}.new`, JSON.stringify(scene, null, '\t'));
			await replaceFile();
			return scene;
		});
	last = next;
	return next;
}

/**
 * Hears the scene now and after every change, until the returned function is called. It watches the
 * file, so changes sent to one dev server get to games open on another.
 */
export async function watchSandbox(listener: (scene: SandboxScene) => void): Promise<() => void> {
	await mkdir(FOLDER, { recursive: true });
	let timer: ReturnType<typeof setTimeout> | undefined;
	let stopped = false;
	const send = () =>
		readSandbox().then(
			(scene) => {
				if (!stopped) listener(scene);
			},
			(err) => console.error('[orbital-velocity] reading the Sandbox failed:', err)
		);
	const watcher = watch(FOLDER, (_, name) => {
		if (name !== NAME) return;
		clearTimeout(timer);
		timer = setTimeout(send, SETTLE);
	});
	watcher.on('error', (err) =>
		console.error('[orbital-velocity] watching the Sandbox failed:', err)
	);
	void send();
	return () => {
		stopped = true;
		clearTimeout(timer);
		watcher.close();
	};
}
