import { watch } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { emptySandbox, usualPilot } from '$lib/data/orbitalVelocity/sandbox';
import type { SandboxScene } from '$lib/types/orbitalVelocity';
import { afterCommands } from './sandbox';

const FOLDER = 'data/orbital-velocity';
const SESSIONS = `${FOLDER}/sessions`;
/** Milliseconds after its last change that the files of a session are kept. */
const SESSION_KEPT = 24 * 3600_000;
const PATIENCE = 90_000;
const LOOK = 150;
/** Milliseconds that a change to the file is left to settle. */
const SETTLE = 40;

/** The files of a session, or of the Sandbox that's shared when that's null. */
const filesOf = (session: string | null) =>
	session === null
		? { folder: FOLDER, name: 'sandbox.json', answer: 'sandbox-answer.json' }
		: { folder: SESSIONS, name: `${session}.json`, answer: `${session}.answer.json` };

export async function readSandbox(session: string | null): Promise<SandboxScene> {
	const { folder, name } = filesOf(session);
	const text = await readFile(`${folder}/${name}`, 'utf8').catch((err: NodeJS.ErrnoException) => {
		if (err.code === 'ENOENT') return '{}';
		throw err;
	});
	const scene = { ...emptySandbox(), ...JSON.parse(text) };
	return { ...scene, pilot: { ...usualPilot(), ...scene.pilot } };
}

/** Windows won't replace a file while another dev server is reading it, which is over in a moment. */
async function replaceFile(file: string): Promise<void> {
	for (let left = 10; ; left--) {
		try {
			return await rename(`${file}.new`, file);
		} catch (err) {
			if (!left || (err as NodeJS.ErrnoException).code !== 'EPERM') throw err;
			await new Promise((resolve) => setTimeout(resolve, 20));
		}
	}
}

let last: Promise<unknown> = Promise.resolve();

/** Does something with the files after whatever is already being saved. */
function afterLast<T>(what: () => Promise<T>): Promise<T> {
	const next = last.catch(() => {}).then(what);
	last = next;
	return next;
}

async function writeScene(session: string | null, scene: SandboxScene): Promise<void> {
	const { folder, name } = filesOf(session);
	await mkdir(folder, { recursive: true });
	// Moved into place, so that nobody reads half of it.
	await writeFile(`${folder}/${name}.new`, JSON.stringify(scene, null, '\t'));
	await replaceFile(`${folder}/${name}`);
}

/** Empties a session, and clears away others that haven't been used for a while. */
export function emptySession(session: string): Promise<void> {
	return afterLast(async () => {
		await rm(`${SESSIONS}/${filesOf(session).answer}`, { force: true });
		await writeScene(session, emptySandbox());
		for (const name of await readdir(SESSIONS)) {
			const file = `${SESSIONS}/${name}`;
			const changed = await stat(file).catch(() => null);
			if (changed && Date.now() - changed.mtimeMs > SESSION_KEPT) await rm(file, { force: true });
		}
	});
}

const NOTE_LENGTH = 200;

/**
 * Changes the scene and saves it, after whatever is already being saved. A change from outside the
 * game is marked as one, with a `note` that stays until the next. A note can come without commands.
 */
export function changeSandbox(
	session: string | null,
	commands: unknown,
	{ note, inGame }: { note?: unknown; inGame: boolean }
): Promise<SandboxScene> {
	return afterLast(async () => {
		const before = await readSandbox(session);
		const only = commands === undefined && note !== undefined;
		const scene = only ? before : afterCommands(before, commands);
		if (!inGame) {
			const said = note === undefined ? scene.status?.note : note;
			scene.status = { note: String(said ?? '').slice(0, NOTE_LENGTH), at: Date.now() };
		}
		await writeScene(session, scene);
		return scene;
	});
}

/**
 * Hears the scene now and after every change, until the returned function is called. It watches the
 * file, so changes sent to one dev server get to games open on another.
 */
export async function watchSandbox(
	session: string | null,
	listener: (scene: SandboxScene) => void
): Promise<() => void> {
	const { folder, name } = filesOf(session);
	await mkdir(folder, { recursive: true });
	let timer: ReturnType<typeof setTimeout> | undefined;
	let stopped = false;
	const send = () =>
		readSandbox(session).then(
			(scene) => {
				if (!stopped) listener(scene);
			},
			(err) => console.error('[orbital-velocity] reading the Sandbox failed:', err)
		);
	const watcher = watch(folder, (_, changed) => {
		if (changed !== name) return;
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

export async function answerSandbox(
	session: string | null,
	id: number,
	result: unknown
): Promise<void> {
	const { folder, answer } = filesOf(session);
	await mkdir(folder, { recursive: true });
	const spare = `${folder}/${answer}.${id}`;
	await writeFile(spare, JSON.stringify({ id, result: result ?? null }));
	await rename(spare, `${folder}/${answer}`);
}

/** Waits for a game that's open in the Sandbox to carry out a `play` command. Null if none did. */
export async function sandboxAnswer(
	session: string | null,
	id: number
): Promise<{ result: unknown } | null> {
	const { folder, answer: file } = filesOf(session);
	for (const end = Date.now() + PATIENCE; Date.now() < end; ) {
		const text = await readFile(`${folder}/${file}`, 'utf8').catch(() => 'null');
		const answer = JSON.parse(text) as { id: number; result: unknown } | null;
		if (answer?.id === id) return { result: answer.result };
		await new Promise((resolve) => setTimeout(resolve, LOOK));
	}
	return null;
}
